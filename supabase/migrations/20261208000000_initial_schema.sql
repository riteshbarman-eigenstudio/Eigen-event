-- Phase 1 schema: identity, organisations, roles, events and ticket types.
-- Every table has row-level security. Signed-out visitors get no access.

create extension if not exists pgcrypto with schema extensions;
create schema if not exists private;

create type public.org_role as enum ('owner', 'manager', 'finance', 'door_staff', 'volunteer');
create type public.event_format as enum ('in-person', 'virtual', 'hybrid');
create type public.event_status as enum ('draft', 'on-sale', 'live', 'ended');
create type public.event_visibility as enum ('public', 'unlisted', 'private');

-- ---------- tables ----------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '' check (char_length(full_name) <= 120),
  created_at timestamptz not null default now()
);

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  contact_email text check (char_length(contact_email) <= 320),
  currency text not null default 'INR' check (currency in ('INR', 'USD', 'EUR')),
  created_at timestamptz not null default now()
);

create table public.memberships (
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.org_role not null,
  created_at timestamptz not null default now(),
  primary key (organization_id, user_id),
  -- One organisation per person until there is an organisation switcher.
  unique (user_id)
);

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  email text not null check (char_length(email) <= 320),
  role public.org_role not null,
  token_hash text not null unique, -- sha-256 hex; the token itself is never stored
  invited_by uuid default auth.uid() references public.profiles (id) on delete set null,
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  name text not null check (char_length(btrim(name)) between 1 and 160),
  description text not null default '' check (char_length(description) <= 10000),
  category text,
  language text not null default 'en',
  tags text[] not null default '{}',
  thumbnail_path text,
  format public.event_format not null,
  venue text not null default '',
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  timezone text not null default 'Asia/Kolkata',
  capacity integer not null check (capacity > 0),
  status public.event_status not null default 'draft',
  visibility public.event_visibility not null default 'public',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

create table public.ticket_types (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  price_minor integer not null check (price_minor >= 0), -- paise / cents
  currency text not null default 'INR' check (currency in ('INR', 'USD', 'EUR')),
  quantity integer not null check (quantity > 0),
  created_at timestamptz not null default now()
);

create index on public.invitations (organization_id);
create index on public.events (organization_id);
create index on public.ticket_types (event_id);

-- ---------- policy helpers ----------
-- security definer, so policies on memberships do not recurse into themselves.

create function private.has_role(org uuid, allowed public.org_role[])
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.memberships
    where organization_id = org and user_id = (select auth.uid()) and role = any (allowed)
  );
$$;

create function private.is_member(org uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.memberships where organization_id = org and user_id = (select auth.uid())
  );
$$;

create function private.is_teammate(other uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.memberships mine
    join public.memberships theirs using (organization_id)
    where mine.user_id = (select auth.uid()) and theirs.user_id = other
  );
$$;

create function private.event_org(event uuid)
returns uuid language sql stable security definer set search_path = '' as $$
  select organization_id from public.events where id = event;
$$;

-- ---------- triggers ----------

create function private.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  -- Signup metadata is user-editable: it is used for the display name only, never for roles.
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120));
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function private.handle_new_user();

create function private.sync_user_email()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_email_changed after update of email on auth.users
for each row execute function private.sync_user_email();

create function private.keep_last_owner()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.role = 'owner' and (tg_op = 'DELETE' or new.role <> 'owner') then
    -- Lock the organisation so two owners cannot demote each other at once.
    perform 1 from public.organizations where id = old.organization_id for update;
    -- Not found means the whole organisation is being deleted, which is allowed.
    if found and not exists (
      select 1 from public.memberships
      where organization_id = old.organization_id and role = 'owner' and user_id <> old.user_id
    ) then
      raise exception 'last_owner';
    end if;
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create trigger keep_last_owner before update or delete on public.memberships
for each row execute function private.keep_last_owner();

create function private.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger events_touch_updated_at before update on public.events
for each row execute function private.touch_updated_at();

-- ---------- actions ----------

create function public.create_organization(org_name text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  new_id uuid;
begin
  if uid is null then
    raise exception 'not_signed_in';
  end if;
  if exists (select 1 from public.memberships where user_id = uid) then
    raise exception 'already_in_organization';
  end if;
  insert into public.organizations (name, contact_email)
  values (btrim(org_name), (select email from public.profiles where id = uid))
  returning id into new_id;
  insert into public.memberships (organization_id, user_id, role) values (new_id, uid, 'owner');
  return new_id;
end;
$$;

create function public.accept_invitation(token text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  invite public.invitations;
  my_email text;
begin
  select email into my_email from auth.users where id = uid and email_confirmed_at is not null;
  if my_email is null then
    raise exception 'not_signed_in';
  end if;

  select * into invite from public.invitations
  where token_hash = encode(extensions.digest(token, 'sha256'), 'hex')
    and accepted_at is null and expires_at > now()
  for update;

  -- One message for unknown, used, expired and wrong-person, so nothing is revealed.
  if invite.id is null or lower(invite.email) <> lower(my_email) then
    raise exception 'invalid_invitation';
  end if;
  if exists (select 1 from public.memberships where user_id = uid) then
    raise exception 'already_in_organization';
  end if;

  insert into public.memberships (organization_id, user_id, role) values (invite.organization_id, uid, invite.role);
  update public.invitations set accepted_at = now() where id = invite.id;
  return invite.organization_id;
end;
$$;

-- ---------- grants ----------

revoke all on public.profiles, public.organizations, public.memberships, public.invitations, public.events, public.ticket_types
  from anon, authenticated;

grant select, update (full_name) on public.profiles to authenticated;
grant select, update (name, contact_email, currency) on public.organizations to authenticated;
grant select, delete, update (role) on public.memberships to authenticated;
grant select, delete, insert (organization_id, email, role, token_hash) on public.invitations to authenticated;
grant select, insert, update, delete on public.events, public.ticket_types to authenticated;

revoke execute on function public.create_organization(text), public.accept_invitation(text) from public, anon;
grant execute on function public.create_organization(text), public.accept_invitation(text) to authenticated;

revoke execute on all functions in schema private from public;
grant usage on schema private to authenticated;
grant execute on function
  private.has_role(uuid, public.org_role[]), private.is_member(uuid), private.is_teammate(uuid), private.event_org(uuid)
  to authenticated;

-- ---------- row-level security ----------

alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.memberships enable row level security;
alter table public.invitations enable row level security;
alter table public.events enable row level security;
alter table public.ticket_types enable row level security;

create policy "read self and teammates" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or private.is_teammate(id));
create policy "update self" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "members read" on public.organizations for select to authenticated
  using (private.is_member(id));
create policy "owners update" on public.organizations for update to authenticated
  using (private.has_role(id, '{owner}')) with check (private.has_role(id, '{owner}'));

create policy "members read" on public.memberships for select to authenticated
  using (private.is_member(organization_id));
create policy "owners update" on public.memberships for update to authenticated
  using (private.has_role(organization_id, '{owner}')) with check (private.has_role(organization_id, '{owner}'));
create policy "owners delete" on public.memberships for delete to authenticated
  using (private.has_role(organization_id, '{owner}'));

create policy "owners read" on public.invitations for select to authenticated
  using (private.has_role(organization_id, '{owner}'));
create policy "owners create" on public.invitations for insert to authenticated
  with check (private.has_role(organization_id, '{owner}'));
create policy "owners delete" on public.invitations for delete to authenticated
  using (private.has_role(organization_id, '{owner}'));

create policy "members read" on public.events for select to authenticated
  using (private.is_member(organization_id));
create policy "editors create" on public.events for insert to authenticated
  with check (private.has_role(organization_id, '{owner,manager}'));
create policy "editors update" on public.events for update to authenticated
  using (private.has_role(organization_id, '{owner,manager}'))
  with check (private.has_role(organization_id, '{owner,manager}'));
create policy "owners delete" on public.events for delete to authenticated
  using (private.has_role(organization_id, '{owner}'));

create policy "members read" on public.ticket_types for select to authenticated
  using (private.is_member(private.event_org(event_id)));
create policy "editors create" on public.ticket_types for insert to authenticated
  with check (private.has_role(private.event_org(event_id), '{owner,manager}'));
create policy "editors update" on public.ticket_types for update to authenticated
  using (private.has_role(private.event_org(event_id), '{owner,manager}'))
  with check (private.has_role(private.event_org(event_id), '{owner,manager}'));
create policy "owners delete" on public.ticket_types for delete to authenticated
  using (private.has_role(private.event_org(event_id), '{owner}'));
