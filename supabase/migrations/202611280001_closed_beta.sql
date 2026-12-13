begin;
set local lock_timeout = '5s';

-- Depends on the existing identity migration (202611270001).
alter table private.account_access add column beta_approved_at timestamptz;

-- Keep the same admins who could administer the legacy application. Existing
-- members, suspended admins, and unverified admins still need explicit approval.
do $$
begin
  update private.account_access a
  set beta_approved_at = now()
  from auth.users u
  where a.user_id = u.id
    and a.role = 'admin'
    and a.status = 'active'
    and u.email_confirmed_at is not null;

  if not found then
    raise exception 'Closed beta migration requires a verified active legacy admin';
  end if;
end;
$$;

create or replace function public.current_account_role() returns text
language sql stable security definer set search_path = '' as $$
  select a.role
  from private.account_access a
  join auth.users u on u.id = a.user_id
  where a.user_id = (select auth.uid())
    and a.status = 'active'
    and a.beta_approved_at is not null
    and u.email_confirmed_at is not null;
$$;
revoke all on function public.current_account_role() from public, anon, authenticated;
grant execute on function public.current_account_role() to authenticated;

-- The browser can read only its own status. Role and approval stay operator-managed.
create function public.current_beta_status() returns text
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select case
      when a.status = 'suspended' then 'suspended'
      when u.email_confirmed_at is null then 'unverified'
      when a.beta_approved_at is null then 'pending'
      else 'approved'
    end
    from private.account_access a
    join auth.users u on u.id = a.user_id
    where a.user_id = (select auth.uid())
  ), 'unavailable');
$$;
revoke all on function public.current_beta_status() from public, anon, authenticated;
grant execute on function public.current_beta_status() to authenticated;

commit;
