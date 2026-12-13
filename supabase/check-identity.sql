-- Run the whole read-only statement in the existing project's SQL Editor.
-- Requires the legacy identity tables. The result contains counts, not user identities.
with catalog_objects as (
  select to_regnamespace('private') as private_schema,
    to_regclass('public.profiles') as profiles_table,
    to_regprocedure('public.current_account_role()') as legacy_role,
    to_regprocedure('public.current_beta_status()') as beta_status,
    to_regprocedure('private.create_identity()') as create_identity,
    to_regprocedure('private.touch_profile()') as touch_profile
), relations as (
  select n.nspname as schema_name, c.relname as relation_name, c.relrowsecurity as rls_enabled
  from pg_catalog.pg_class c
  join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  where (n.nspname, c.relname) in (('public', 'profiles'), ('private', 'account_access'), ('storage', 'objects'))
), policies as (
  select schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
  from pg_catalog.pg_policies
  where (schemaname, tablename) in (('public', 'profiles'), ('private', 'account_access'), ('storage', 'objects'))
), identity_columns as (
  select table_schema, table_name, ordinal_position, column_name, data_type, is_nullable
  from information_schema.columns
  where (table_schema, table_name) in (('public', 'profiles'), ('private', 'account_access'))
), prerequisites as (
  select o.legacy_role is not null as legacy_role_exists,
    o.beta_status is not null as beta_status_exists,
    exists (
      select 1 from identity_columns c
      where (c.table_schema, c.table_name, c.column_name) = ('private', 'account_access', 'beta_approved_at')
    ) as beta_approved_at_exists,
    to_regclass('supabase_migrations.schema_migrations') is not null as has_cli_migration_history,
    exists (
      select 1 from pg_catalog.pg_trigger t
      where t.tgrelid = to_regclass('auth.users')
        and t.tgname = 'on_auth_user_created' and t.tgenabled in ('O', 'A')
    ) as provisioning_trigger_active
  from catalog_objects o
), account_counts as (
  select count(*) as auth_accounts,
    count(*) filter (where p.id is not null) as profiles,
    count(*) filter (where a.user_id is not null) as identity_access_rows,
    count(*) filter (where a.role = 'admin') as legacy_admins,
    count(*) filter (
      where a.role = 'admin' and a.status = 'active' and u.email_confirmed_at is not null
    ) as eligible_legacy_admins,
    case when (select beta_approved_at_exists from prerequisites) then
      count(*) filter (
        where a.role = 'admin' and a.status = 'active' and u.email_confirmed_at is not null
          and to_jsonb(a)->>'beta_approved_at' is null
      )
    end as eligible_admins_without_approval
  from auth.users u
  left join private.account_access a on a.user_id = u.id
  left join public.profiles p on p.id = u.id
)
select jsonb_build_object(
  'schema_compatibility', jsonb_build_object(
    'columns', coalesce((
      select jsonb_agg(to_jsonb(c) order by c.table_schema, c.table_name, c.ordinal_position)
      from identity_columns c
    ), '[]'::jsonb),
    'profile_image_bucket', (
      select jsonb_build_object('id', b.id, 'public', b.public, 'file_size_limit', b.file_size_limit,
        'allowed_mime_types', b.allowed_mime_types)
      from storage.buckets b where b.id = 'profile-images'
    ),
    'privileges', jsonb_build_object(
      'anon_can_use_private', has_schema_privilege('anon', o.private_schema, 'USAGE'),
      'authenticated_can_use_private', has_schema_privilege('authenticated', o.private_schema, 'USAGE'),
      'anon_can_read_profiles', has_any_column_privilege('anon', o.profiles_table, 'SELECT'),
      'can_insert_profiles', has_any_column_privilege('authenticated', o.profiles_table, 'INSERT'),
      'can_delete_profiles', has_table_privilege('authenticated', o.profiles_table, 'DELETE,TRUNCATE'),
      'anon_can_call_legacy_role', has_function_privilege('anon', o.legacy_role, 'EXECUTE'),
      'can_call_legacy_role', has_function_privilege('authenticated', o.legacy_role, 'EXECUTE'),
      'anon_can_call_beta_status', has_function_privilege('anon', o.beta_status, 'EXECUTE'),
      'can_call_beta_status', has_function_privilege('authenticated', o.beta_status, 'EXECUTE'),
      'editable_profile_columns', coalesce((
        select jsonb_agg(c.column_name order by c.column_name)
        from identity_columns c
        where c.table_schema = 'public' and c.table_name = 'profiles'
          and has_column_privilege('authenticated', o.profiles_table, c.column_name, 'UPDATE')
      ), '[]'::jsonb)
    )
  ),
  'rls', jsonb_build_object(
    'relations', coalesce((
      select jsonb_agg(to_jsonb(r) order by r.schema_name, r.relation_name) from relations r
    ), '[]'::jsonb),
    'policies', coalesce((
      select jsonb_agg(to_jsonb(p) order by p.schemaname, p.tablename, p.policyname) from policies p
    ), '[]'::jsonb)
  ),
  'account_counts', to_jsonb(a),
  'migration_prerequisites', to_jsonb(m),
  'function_definitions', jsonb_build_object(
    'current_account_role', pg_get_functiondef(o.legacy_role),
    'current_beta_status', pg_get_functiondef(o.beta_status),
    'create_identity', pg_get_functiondef(o.create_identity),
    'touch_profile', pg_get_functiondef(o.touch_profile)
  )
) as identity_check
from catalog_objects o cross join prerequisites m cross join account_counts a;
