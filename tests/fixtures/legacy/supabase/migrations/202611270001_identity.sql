begin;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table private.account_access (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('member', 'admin')),
  status text not null default 'active' check (status in ('active', 'suspended'))
);
alter table private.account_access enable row level security;
revoke all on private.account_access from public, anon, authenticated;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,40}$'),
  display_name text check (length(display_name) between 1 and 80),
  avatar_url text check (length(avatar_url) <= 2048 and avatar_url ~ '^https://[^[:space:]/]+'),
  bio text check (length(bio) <= 500),
  website_url text check (length(website_url) <= 2048 and website_url ~ '^https://[^[:space:]/]+'),
  github_url text check (length(github_url) <= 2048 and github_url ~ '^https://github\.com/[a-zA-Z0-9-]+/?$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create function private.create_identity() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into private.account_access (user_id) values (new.id);
  insert into public.profiles (id, username) values (new.id, 'dev_' || replace(new.id::text, '-', ''));
  return new;
end;
$$;
revoke all on function private.create_identity() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users
for each row execute function private.create_identity();

insert into private.account_access (user_id) select id from auth.users;
insert into public.profiles (id, username)
select id, 'dev_' || replace(id::text, '-', '') from auth.users;

create function private.touch_profile() returns trigger
language plpgsql set search_path = '' as $$
begin
  -- Reserve the generated namespace so an editable handle cannot block provisioning.
  if new.username <> old.username and new.username ~ '^dev_[a-f0-9]{32}$' then
    raise check_violation using message = 'Reserved username';
  end if;
  new.updated_at := now();
  return new;
end;
$$;
create trigger before_profile_update before update on public.profiles
for each row execute function private.touch_profile();

-- Caller-only status lookup. NULL fails closed for unconfirmed, suspended or missing identities.
create function public.current_account_role() returns text
language sql stable security definer set search_path = '' as $$
  select a.role from private.account_access a join auth.users u on u.id = a.user_id
  where a.user_id = (select auth.uid()) and a.status = 'active' and u.email_confirmed_at is not null;
$$;
revoke all on function public.current_account_role() from public, anon, authenticated;
grant execute on function public.current_account_role() to authenticated;

alter table public.profiles enable row level security;
revoke all on public.profiles from public, anon, authenticated;
grant select on public.profiles to authenticated;
grant update (username, display_name, avatar_url, bio, website_url, github_url)
  on public.profiles to authenticated;

create policy read_own_profile on public.profiles for select to authenticated
using (id = (select auth.uid()) and (select public.current_account_role()) is not null);
create policy edit_own_profile on public.profiles for update to authenticated
using (id = (select auth.uid()) and (select public.current_account_role()) is not null)
with check (id = (select auth.uid()) and (select public.current_account_role()) is not null);

-- Private storage foundation. Game artwork and its publication rules belong to Phase 3.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('profile-images', 'profile-images', false, 2097152, array['image/jpeg','image/png','image/webp']);

create policy owner_read_profile_images on storage.objects for select to authenticated
using (bucket_id = 'profile-images' and (storage.foldername(name))[1] = (select auth.uid())::text
       and (select public.current_account_role()) is not null);
create policy owner_insert_profile_images on storage.objects for insert to authenticated
with check (bucket_id = 'profile-images' and (storage.foldername(name))[1] = (select auth.uid())::text
            and (select public.current_account_role()) is not null);
create policy owner_remove_profile_images on storage.objects for delete to authenticated
using (bucket_id = 'profile-images' and (storage.foldername(name))[1] = (select auth.uid())::text
       and (select public.current_account_role()) is not null);
commit;
