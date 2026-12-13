begin;
set local lock_timeout = '5s';

create function private.game_https_url(value text) returns boolean
language sql immutable set search_path = '' as $$
  select value is null or (
    char_length(value) <= 2048 and
    value ~ '^https://[A-Za-z0-9.-]+(:[0-9]{1,5})?([/?#][^[:space:]<>"]*)?$' and
    strpos(value, chr(92)) = 0
  )
$$;

create table public.game_listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  status text not null default 'draft' check (status in ('draft','published','hidden','archived')),
  title text not null check (char_length(btrim(title)) between 1 and 100),
  summary text check (char_length(summary) <= 240),
  description text check (char_length(description) <= 6000),
  category text check (category in ('Arcade','Puzzle','Adventure','Strategy','Simulation','Other')),
  cover_path text check (cover_path is null or cover_path ~
    ('^' || owner_id::text || '/' || id::text || '/[A-Za-z0-9-]+[.](jpg|png|webp)$')),
  game_url text check (private.game_https_url(game_url)),
  inspiration text check (char_length(inspiration) <= 2500),
  development text check (char_length(development) <= 2500),
  instructions text check (char_length(instructions) <= 2500),
  ai_tools text[] not null default '{}' check (
    cardinality(ai_tools) <= 12 and char_length(array_to_string(ai_tools,'|')) <= 600
  ),
  repository_url text check (private.game_https_url(repository_url)),
  wiki_url text check (private.game_https_url(wiki_url)),
  credits text check (char_length(credits) <= 1000),
  published_at timestamptz,
  updated_at timestamptz not null default now(),
  constraint game_publish_fields check (
    status not in ('published','hidden') or (
      nullif(btrim(summary),'') is not null and nullif(btrim(description),'') is not null
      and category is not null and cover_path is not null and game_url is not null
      and nullif(btrim(inspiration),'') is not null and nullif(btrim(development),'') is not null
      and nullif(btrim(instructions),'') is not null and nullif(btrim(array_to_string(ai_tools,'')),'') is not null
    )
  )
);

create index game_listings_owner on public.game_listings(owner_id);
create index game_listings_discovery on public.game_listings(published_at desc,id) where status = 'published';

alter table public.game_listings enable row level security;
revoke all on public.game_listings from anon, authenticated;
grant select (id,status,title,summary,description,category,cover_path,game_url,inspiration,development,
  instructions,ai_tools,repository_url,wiki_url,credits,published_at,updated_at)
  on public.game_listings to anon, authenticated;
grant insert (id,status,title,summary,description,category,cover_path,game_url,inspiration,development,
  instructions,ai_tools,repository_url,wiki_url,credits)
  on public.game_listings to authenticated;
grant update (status,title,summary,description,category,cover_path,game_url,inspiration,development,
  instructions,ai_tools,repository_url,wiki_url,credits)
  on public.game_listings to authenticated;
grant execute on function private.game_https_url(text) to authenticated;

create policy read_published_games on public.game_listings for select to anon,authenticated
using (status = 'published');
create policy read_beta_games on public.game_listings for select to authenticated
using ((select public.current_account_role()) is not null
  and (owner_id = (select auth.uid()) or (select public.current_account_role()) = 'admin'));
create policy create_own_games on public.game_listings for insert to authenticated
with check ((select public.current_account_role()) is not null and owner_id = (select auth.uid()) and status = 'draft');
create policy update_own_games on public.game_listings for update to authenticated
using ((select public.current_account_role()) is not null and owner_id = (select auth.uid()))
with check ((select public.current_account_role()) is not null and owner_id = (select auth.uid()) and status <> 'hidden');

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('game-covers','game-covers',false,2097152,array['image/jpeg','image/png','image/webp']);

-- Cover policies use an exact listing-owned path. Unpublished images require the same owner check as the listing.
create function private.game_cover_allowed(object_name text, action text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select from public.game_listings g
    where (
      action = 'read' and g.status = 'published' and g.cover_path = object_name
    ) or (
      public.current_account_role() is not null
      and g.owner_id = auth.uid()
      and object_name ~ ('^' || g.owner_id::text || '/' || g.id::text || '/[A-Za-z0-9-]+[.](jpg|png|webp)$')
      and (action = 'read' or (g.status <> 'hidden' and
        (action = 'insert' or (action = 'remove' and g.cover_path is distinct from object_name))))
    )
  )
$$;
revoke all on function private.game_cover_allowed(text,text) from public, anon, authenticated;
grant execute on function private.game_cover_allowed(text,text) to anon, authenticated;
create policy read_game_covers on storage.objects for select to anon,authenticated
using (bucket_id = 'game-covers' and private.game_cover_allowed(name,'read'));
create policy insert_game_covers on storage.objects for insert to authenticated
with check (bucket_id = 'game-covers' and private.game_cover_allowed(name,'insert'));
create policy remove_unused_game_covers on storage.objects for delete to authenticated
using (bucket_id = 'game-covers' and private.game_cover_allowed(name,'remove'));

create function private.prepare_game_listing() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and old.status = 'hidden' and
     (public.current_account_role() is distinct from 'admin' or old.owner_id = auth.uid() and new.status <> 'published') then
    raise insufficient_privilege using message = 'This listing is under moderation.';
  end if;
  if new.status = 'published' and not exists (
    select from storage.objects where bucket_id = 'game-covers' and name = new.cover_path
  ) then
    raise check_violation using message = 'A saved cover is required.';
  end if;
  if new.status = 'published' and (tg_op = 'INSERT' or old.status in ('draft','archived')) then
    new.published_at := now();
  end if;
  new.updated_at := now();
  return new;
end
$$;
create trigger prepare_game_listing before insert or update on public.game_listings
for each row execute function private.prepare_game_listing();

create table private.game_activity (
  game_id uuid primary key references public.game_listings(id) on delete cascade,
  views integer not null default 0,
  plays integer not null default 0
);

create table private.beta_items (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('report','feedback')),
  game_id uuid references public.game_listings(id),
  message text not null check (char_length(btrim(message)) between 1 and 2000),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  check ((kind = 'report') = (game_id is not null))
);

alter table private.game_activity enable row level security;
alter table private.beta_items enable row level security;
revoke all on private.game_activity, private.beta_items from public,anon,authenticated;

create function public.record_game_event(target uuid, event text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if event is null or event not in ('view','play') then
    raise invalid_parameter_value using message = 'Unknown interaction.';
  end if;
  perform 1 from public.game_listings g where g.id = target and g.status = 'published' for share;
  if not found then
    raise invalid_parameter_value using message = 'Game unavailable.';
  end if;
  insert into private.game_activity (game_id,views,plays)
  values (target, (event = 'view')::integer, (event = 'play')::integer)
  on conflict (game_id) do update
    set views = private.game_activity.views + excluded.views, plays = private.game_activity.plays + excluded.plays;
end
$$;

create function public.my_game_statistics()
returns table(game_id uuid, views integer, plays integer)
language sql stable security definer set search_path = '' as $$
  select g.id, coalesce(a.views,0), coalesce(a.plays,0)
  from public.game_listings g left join private.game_activity a on a.game_id = g.id
  where public.current_account_role() is not null and g.owner_id = auth.uid()
$$;

create function public.submit_beta_feedback(body text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if public.current_account_role() is null then raise insufficient_privilege; end if;
  insert into private.beta_items (kind,message) values ('feedback', btrim(body));
end
$$;

create function public.report_game(target uuid, body text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if public.current_account_role() is null then raise insufficient_privilege; end if;
  perform 1 from public.game_listings where id = target and status = 'published' for share;
  if not found then raise invalid_parameter_value using message = 'Game unavailable.'; end if;
  insert into private.beta_items (kind,game_id,message) values ('report',target,btrim(body));
end
$$;

create function private.require_game_admin() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if public.current_account_role() is distinct from 'admin' then raise insufficient_privilege; end if;
end
$$;
revoke all on function private.require_game_admin() from public,anon,authenticated;

create function public.admin_platform_statistics()
returns table (registered_account_count integer, approved_account_count integer,
  published_game_count integer, game_views bigint, play_clicks bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_game_admin();
  return query select
    (select count(*)::integer from auth.users),
    (select count(*)::integer from private.account_access a join auth.users u on u.id = a.user_id
      where a.status = 'active' and a.beta_approved_at is not null and u.email_confirmed_at is not null),
    (select count(*)::integer from public.game_listings g where g.status = 'published'),
    (select coalesce(sum(views),0) from private.game_activity),
    (select coalesce(sum(plays),0) from private.game_activity);
end
$$;

create function public.admin_beta_inbox()
returns table (id uuid, kind text, game_id uuid, message text, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_game_admin();
  return query select i.id,i.kind,i.game_id,i.message,i.created_at from private.beta_items i
    where i.resolved_at is null order by i.created_at desc,i.id;
end
$$;

create function public.resolve_beta_item(item_kind text, item_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_game_admin();
  update private.beta_items set resolved_at = now()
  where id = item_id and kind = item_kind and resolved_at is null;
  return found;
end
$$;

create function public.moderate_game(target uuid, hide boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_game_admin();
  update public.game_listings set status = case when hide then 'hidden' else 'published' end
  where id = target and ((hide and status = 'published') or (not hide and status = 'hidden'));
  return found;
end
$$;

create function public.set_member_beta_access(target uuid, approve boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_game_admin();
  update private.account_access a
  set beta_approved_at = case when approve then now() else null end
  from auth.users u where a.user_id = target and u.id = a.user_id and a.role = 'member'
    and a.status = 'active' and u.email_confirmed_at is not null
    and ((approve and a.beta_approved_at is null) or (not approve and a.beta_approved_at is not null));
  return found;
end
$$;

revoke all on function public.record_game_event(uuid,text),public.my_game_statistics(),
  public.submit_beta_feedback(text),public.report_game(uuid,text),public.admin_platform_statistics(),
  public.admin_beta_inbox(),public.resolve_beta_item(text,uuid),public.moderate_game(uuid,boolean),
  public.set_member_beta_access(uuid,boolean) from public,anon,authenticated;
grant execute on function public.record_game_event(uuid,text) to anon,authenticated;
grant execute on function public.my_game_statistics(),public.submit_beta_feedback(text),public.report_game(uuid,text),
  public.admin_platform_statistics(),public.admin_beta_inbox(),public.resolve_beta_item(text,uuid),
  public.moderate_game(uuid,boolean),public.set_member_beta_access(uuid,boolean) to authenticated;

notify pgrst, 'reload schema';
commit;
