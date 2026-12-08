-- Phase 2: shareable events. Short description, atomic creation, publish rules,
-- public page access for signed-out visitors and event images.

alter table public.events
  add column summary text not null default '' check (char_length(summary) <= 300),
  add constraint events_tags_limit check (cardinality(tags) <= 10),
  add constraint events_venue_length check (char_length(venue) <= 200),
  add constraint events_own_thumbnail check (thumbnail_path is null or thumbnail_path like organization_id::text || '/%');

-- ---------- publishing needs a ticket ----------

create function private.require_ticket_to_publish()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status <> 'draft'
     and (tg_op = 'INSERT' or old.status = 'draft')
     and not exists (select 1 from public.ticket_types where event_id = new.id) then
    raise exception 'needs_ticket';
  end if;
  return new;
end;
$$;

create trigger events_require_ticket before insert or update of status on public.events
for each row execute function private.require_ticket_to_publish();

create function private.keep_last_ticket()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  event_status public.event_status;
begin
  -- Lock the event so two deletes cannot both think another ticket remains.
  select status into event_status from public.events where id = old.event_id for update;
  -- Not found means the event itself is being deleted, which is allowed.
  if found and event_status <> 'draft'
     and not exists (select 1 from public.ticket_types where event_id = old.event_id and id <> old.id) then
    raise exception 'needs_ticket';
  end if;
  return old;
end;
$$;

create trigger ticket_types_keep_last before delete on public.ticket_types
for each row execute function private.keep_last_ticket();

-- ---------- create an event and its first ticket together ----------

-- security invoker: row-level security decides whether the caller may do this.
create function public.create_event(org uuid, details jsonb, ticket jsonb, publish boolean)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  new_id uuid;
begin
  insert into public.events (
    organization_id, slug, name, summary, description, category, language, tags,
    format, venue, starts_at, ends_at, timezone, capacity, visibility
  ) values (
    org,
    details ->> 'slug',
    details ->> 'name',
    coalesce(details ->> 'summary', ''),
    coalesce(details ->> 'description', ''),
    nullif(details ->> 'category', ''),
    coalesce(details ->> 'language', 'en'),
    array(select jsonb_array_elements_text(coalesce(details -> 'tags', '[]'))),
    (details ->> 'format')::public.event_format,
    coalesce(details ->> 'venue', ''),
    (details ->> 'starts_at')::timestamptz,
    (details ->> 'ends_at')::timestamptz,
    details ->> 'timezone',
    (details ->> 'capacity')::integer,
    (details ->> 'visibility')::public.event_visibility
  )
  returning id into new_id;

  insert into public.ticket_types (event_id, name, price_minor, quantity, currency)
  values (
    new_id,
    ticket ->> 'name',
    (ticket ->> 'price_minor')::integer,
    (ticket ->> 'quantity')::integer,
    (select currency from public.organizations where id = org)
  );

  if publish then
    update public.events set status = 'on-sale' where id = new_id;
  end if;
  return new_id;
end;
$$;

-- ---------- public pages ----------
-- Signed-out visitors get no table access. These functions return only what a public page shows,
-- one event at a time, so unlisted events cannot be listed.

create function public.get_public_event(event_slug text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', e.id,
    'slug', e.slug,
    'name', e.name,
    'summary', e.summary,
    'description', e.description,
    'category', e.category,
    'language', e.language,
    'tags', e.tags,
    'thumbnail_path', e.thumbnail_path,
    'format', e.format,
    'venue', e.venue,
    'starts_at', e.starts_at,
    'ends_at', e.ends_at,
    'timezone', e.timezone,
    'status', e.status,
    'visibility', e.visibility,
    'organizer', o.name,
    'tickets', coalesce((
      select jsonb_agg(jsonb_build_object('id', t.id, 'name', t.name, 'price_minor', t.price_minor, 'currency', t.currency) order by t.created_at, t.id)
      from public.ticket_types t where t.event_id = e.id
    ), '[]'::jsonb)
  )
  from public.events e
  join public.organizations o on o.id = e.organization_id
  where e.slug = event_slug and e.status <> 'draft' and e.visibility in ('public', 'unlisted');
$$;

create function public.list_public_events()
returns table (slug text, updated_at timestamptz) language sql stable security definer set search_path = '' as $$
  select slug, updated_at from public.events
  where status <> 'draft' and visibility = 'public'
  order by updated_at desc
  limit 5000;
$$;

revoke execute on function public.create_event(uuid, jsonb, jsonb, boolean) from public, anon;
grant execute on function public.create_event(uuid, jsonb, jsonb, boolean) to authenticated;
grant execute on function public.get_public_event(text), public.list_public_events() to anon, authenticated;
revoke execute on function private.require_ticket_to_publish(), private.keep_last_ticket() from public;

-- ---------- event images ----------
-- Public to read by address; written only by the organisation's owners and managers,
-- into a folder named after the organisation.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('event-images', 'event-images', true, 2097152, array['image/png', 'image/jpeg']);

create function private.folder_org(object_name text)
returns uuid language sql immutable set search_path = '' as $$
  select case
    when split_part(object_name, '/', 1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then split_part(object_name, '/', 1)::uuid
  end;
$$;

revoke execute on function private.folder_org(text) from public;
grant execute on function private.folder_org(text) to authenticated;

create policy "event images: editors read" on storage.objects for select to authenticated
  using (bucket_id = 'event-images' and private.has_role(private.folder_org(name), '{owner,manager}'));
create policy "event images: editors upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'event-images' and private.has_role(private.folder_org(name), '{owner,manager}'));
create policy "event images: editors delete" on storage.objects for delete to authenticated
  using (bucket_id = 'event-images' and private.has_role(private.folder_org(name), '{owner,manager}'));
