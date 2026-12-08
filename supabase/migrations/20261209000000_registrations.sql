-- Phase 3: registrations, tickets and check-in.
-- All writes go through the functions below; nobody has direct write access to these tables.

create type public.payment_state as enum ('free', 'due', 'paid');
create type public.order_status as enum ('confirmed', 'cancelled');

-- ---------- tables ----------

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  buyer_name text not null check (char_length(btrim(buyer_name)) between 1 and 120),
  buyer_email text not null check (char_length(buyer_email) between 3 and 320 and buyer_email = lower(buyer_email)),
  total_minor bigint not null check (total_minor >= 0),
  currency text not null,
  payment public.payment_state not null,
  status public.order_status not null default 'confirmed',
  source text not null check (source in ('page', 'import')),
  token_hash text unique, -- sha-256 of the secret ticket link; null for imports
  client_hash text, -- keyed hash of the network address, used only to limit abuse
  paid_at timestamptz,
  paid_by uuid references public.profiles (id) on delete set null,
  cancelled_at timestamptz,
  created_at timestamptz not null default now()
);

-- One row per ticket. The price is what was agreed when booking.
create table public.attendees (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  event_id uuid not null references public.events (id) on delete cascade,
  -- No cascade: a ticket type with bookings cannot be removed.
  ticket_type_id uuid not null references public.ticket_types (id),
  position integer not null default 1,
  name text not null check (char_length(btrim(name)) between 1 and 140),
  email text not null check (char_length(email) <= 320),
  company text not null default '' check (char_length(company) <= 120),
  price_minor integer not null check (price_minor >= 0),
  code text not null unique default replace(gen_random_uuid()::text, '-', ''),
  created_at timestamptz not null default now()
);

create table public.check_ins (
  attendee_id uuid primary key references public.attendees (id) on delete cascade,
  event_id uuid not null references public.events (id) on delete cascade,
  checked_in_at timestamptz not null default now(),
  checked_in_by uuid references public.profiles (id) on delete set null
);

create index on public.orders (event_id);
create index on public.orders (client_hash, created_at);
create index on public.attendees (event_id);
create index on public.attendees (order_id);
create index on public.attendees (ticket_type_id);
create index on public.check_ins (event_id);

revoke all on public.orders, public.attendees, public.check_ins from anon, authenticated;
grant select on public.orders, public.attendees, public.check_ins to authenticated;

alter table public.orders enable row level security;
alter table public.attendees enable row level security;
alter table public.check_ins enable row level security;

create policy "money roles read" on public.orders for select to authenticated
  using (private.has_role(private.event_org(event_id), '{owner,manager,finance}'));
-- Others read the guest list through event_guests(), which leaves out ticket codes.
create policy "money roles read" on public.attendees for select to authenticated
  using (private.has_role(private.event_org(event_id), '{owner,manager,finance}'));
create policy "members read" on public.check_ins for select to authenticated
  using (private.is_member(private.event_org(event_id)));

-- ---------- helpers ----------

/** Places taken, for the whole event or one ticket type. */
create function private.booked(target_event uuid, target_ticket uuid default null)
returns integer language sql stable security definer set search_path = '' as $$
  select count(*)::integer
  from public.attendees a join public.orders o on o.id = a.order_id
  where a.event_id = target_event and o.status = 'confirmed'
    and (target_ticket is null or a.ticket_type_id = target_ticket);
$$;

create function private.require_role(org uuid, allowed public.org_role[])
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if org is null or not private.has_role(org, allowed) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
end;
$$;

-- ---------- limits cannot drop below what is booked ----------

create function private.guard_capacity()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.capacity < old.capacity and new.capacity < private.booked(new.id) then
    raise exception 'below_booked';
  end if;
  return new;
end;
$$;

create trigger events_guard_capacity before update of capacity on public.events
for each row execute function private.guard_capacity();

create function private.guard_ticket()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.event_id <> old.event_id then
    raise exception 'ticket_moved';
  end if;
  if new.quantity < old.quantity then
    -- Wait for any booking in progress.
    perform 1 from public.events where id = old.event_id for update;
    if new.quantity < private.booked(old.event_id, old.id) then
      raise exception 'below_booked';
    end if;
  end if;
  return new;
end;
$$;

create trigger ticket_types_guard before update on public.ticket_types
for each row execute function private.guard_ticket();

-- ---------- booking ----------

-- Only the server may call this (it supplies client_hash, which the rate limit relies on).
create function public.register_for_event(
  event_slug text, buyer_name text, buyer_email text, items jsonb, token_hash text, client_hash text
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  event public.events;
  address text := lower(btrim(buyer_email));
  person text := btrim(buyer_name);
  wanted integer;
  total bigint;
  money text;
  currencies integer;
  state public.payment_state;
  new_order uuid;
  item record;
  place integer := 0;
begin
  -- The lock makes bookings for one event wait their turn, so the last place goes once.
  select * into event from public.events e where e.slug = event_slug for update;
  if event.id is null or event.status in ('draft', 'ended') or event.visibility = 'private' or event.ends_at <= now() then
    raise exception 'closed';
  end if;

  if jsonb_typeof(items) is distinct from 'array' or jsonb_array_length(items) not between 1 and 10 then
    raise exception 'invalid';
  end if;
  if exists (
       select 1 from jsonb_to_recordset(items) as i (ticket_type_id uuid, quantity integer)
       left join public.ticket_types t on t.id = i.ticket_type_id and t.event_id = event.id
       where t.id is null or i.quantity is null or i.quantity < 1
     )
     or (select count(distinct i.ticket_type_id) from jsonb_to_recordset(items) as i (ticket_type_id uuid)) <> jsonb_array_length(items)
  then
    raise exception 'invalid';
  end if;

  select sum(i.quantity), sum(i.quantity::bigint * t.price_minor), min(t.currency), count(distinct t.currency)
    into wanted, total, money, currencies
  from jsonb_to_recordset(items) as i (ticket_type_id uuid, quantity integer)
  join public.ticket_types t on t.id = i.ticket_type_id;

  if wanted > 10 or currencies <> 1 then
    raise exception 'invalid';
  end if;

  if (select count(*) from public.orders o where o.client_hash = register_for_event.client_hash and o.created_at > now() - interval '10 minutes') >= 5 then
    raise exception 'too_many';
  end if;
  if (
    select count(*) from public.attendees a join public.orders o on o.id = a.order_id
    where o.event_id = event.id and o.status = 'confirmed' and o.buyer_email = address
  ) + wanted > 10 then
    raise exception 'email_limit';
  end if;

  if private.booked(event.id) + wanted > event.capacity or exists (
    select 1 from jsonb_to_recordset(items) as i (ticket_type_id uuid, quantity integer)
    join public.ticket_types t on t.id = i.ticket_type_id
    where private.booked(event.id, t.id) + i.quantity > t.quantity
  ) then
    raise exception 'sold_out';
  end if;

  state := case when total > 0 then 'due' else 'free' end;
  insert into public.orders (event_id, buyer_name, buyer_email, total_minor, currency, payment, source, token_hash, client_hash)
  values (event.id, person, address, total, money, state, 'page', register_for_event.token_hash, register_for_event.client_hash)
  returning id into new_order;

  for item in
    select t.id, t.price_minor, i.quantity
    from jsonb_to_recordset(items) as i (ticket_type_id uuid, quantity integer)
    join public.ticket_types t on t.id = i.ticket_type_id
    order by t.created_at, t.id
  loop
    for n in 1 .. item.quantity loop
      place := place + 1;
      insert into public.attendees (order_id, event_id, ticket_type_id, position, name, email, price_minor)
      values (
        new_order, event.id, item.id, place,
        case when place = 1 then person else person || ' (guest ' || (place - 1) || ')' end,
        address, item.price_minor
      );
    end loop;
  end loop;

  return jsonb_build_object('order_id', new_order, 'total_minor', total, 'currency', money, 'payment', state);
end;
$$;

-- ---------- the guest's ticket ----------

-- Anyone holding the secret link may read this one booking.
create function public.get_ticket(token text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'buyer_name', o.buyer_name,
    'status', o.status,
    'payment', o.payment,
    'total_minor', o.total_minor,
    'currency', o.currency,
    'event', jsonb_build_object(
      'name', e.name, 'slug', e.slug, 'starts_at', e.starts_at, 'ends_at', e.ends_at,
      'timezone', e.timezone, 'venue', e.venue, 'organizer', org.name
    ),
    -- A cancelled booking has no usable codes.
    'guests', case when o.status = 'cancelled' then '[]'::jsonb else (
      select jsonb_agg(jsonb_build_object('name', a.name, 'ticket', t.name, 'code', a.code) order by a.position)
      from public.attendees a join public.ticket_types t on t.id = a.ticket_type_id
      where a.order_id = o.id
    ) end
  )
  from public.orders o
  join public.events e on e.id = o.event_id
  join public.organizations org on org.id = e.organization_id
  where o.token_hash = encode(extensions.digest(token, 'sha256'), 'hex');
$$;

-- ---------- the door ----------

-- Give a ticket code (scanned or typed) or a guest id (found by name).
create function public.check_in(target_event uuid, ticket_code text default null, guest uuid default null, allow_unpaid boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  found_guest record;
  used_at timestamptz;
  outcome text;
begin
  perform private.require_role(private.event_org(target_event), '{owner,manager,door_staff}');

  select a.id, a.name, t.name as ticket, o.id as order_id, o.status, o.payment, o.total_minor, o.currency
    into found_guest
  from public.attendees a
  join public.orders o on o.id = a.order_id
  join public.ticket_types t on t.id = a.ticket_type_id
  where a.event_id = target_event and (a.code = ticket_code or a.id = guest)
  -- Lock the booking so it cannot be cancelled halfway through.
  for update of o;

  if found_guest.id is null then
    return jsonb_build_object('result', 'unknown');
  end if;

  select c.checked_in_at into used_at from public.check_ins c where c.attendee_id = found_guest.id;
  if found_guest.status = 'cancelled' then
    outcome := 'cancelled';
  elsif used_at is not null then
    outcome := 'already';
  elsif found_guest.payment = 'due' and not allow_unpaid then
    outcome := 'payment_due';
  else
    insert into public.check_ins (attendee_id, event_id, checked_in_by)
    values (found_guest.id, target_event, auth.uid())
    returning checked_in_at into used_at;
    outcome := 'ok';
  end if;

  return jsonb_build_object(
    'result', outcome,
    'guest', found_guest.id,
    'name', found_guest.name,
    'ticket', found_guest.ticket,
    'order_id', found_guest.order_id,
    'due_minor', case when found_guest.payment = 'due' then found_guest.total_minor else 0 end,
    'currency', found_guest.currency,
    'checked_in_at', used_at
  );
end;
$$;

-- ---------- money and cancellation ----------

create function public.set_paid(target_order uuid, paid boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  org uuid;
begin
  select private.event_org(o.event_id) into org from public.orders o where o.id = target_order;
  if paid then
    perform private.require_role(org, '{owner,manager,finance,door_staff}');
    update public.orders set payment = 'paid', paid_at = now(), paid_by = auth.uid()
    where id = target_order and payment = 'due' and status = 'confirmed';
  else
    perform private.require_role(org, '{owner,finance}');
    update public.orders set payment = 'due', paid_at = null, paid_by = null
    where id = target_order and payment = 'paid';
  end if;
end;
$$;

create function public.cancel_order(target_order uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  org uuid;
begin
  select private.event_org(o.event_id) into org from public.orders o where o.id = target_order;
  perform private.require_role(org, '{owner,manager}');
  update public.orders set status = 'cancelled', cancelled_at = now() where id = target_order and status = 'confirmed';
end;
$$;

-- ---------- CSV import: all rows or none ----------

create function public.import_attendees(target_event uuid, rows jsonb)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  event public.events;
  guest record;
  money text;
  new_order uuid;
  added integer := 0;
begin
  perform private.require_role(private.event_org(target_event), '{owner,manager}');
  select * into event from public.events where id = target_event for update;

  if jsonb_typeof(rows) is distinct from 'array' or jsonb_array_length(rows) not between 1 and 500 then
    raise exception 'invalid';
  end if;

  for guest in select * from jsonb_to_recordset(rows) as r (name text, email text, company text, ticket_type_id uuid) loop
    select t.currency into money from public.ticket_types t where t.id = guest.ticket_type_id and t.event_id = target_event;
    if money is null then
      raise exception 'invalid';
    end if;
    insert into public.orders (event_id, buyer_name, buyer_email, total_minor, currency, payment, source)
    values (target_event, btrim(guest.name), lower(btrim(guest.email)), 0, money, 'free', 'import')
    returning id into new_order;
    insert into public.attendees (order_id, event_id, ticket_type_id, name, email, company, price_minor)
    values (new_order, target_event, guest.ticket_type_id, btrim(guest.name), lower(btrim(guest.email)), coalesce(btrim(guest.company), ''), 0);
    added := added + 1;
  end loop;

  if private.booked(target_event) > event.capacity or exists (
    select 1 from public.ticket_types t where t.event_id = target_event and private.booked(target_event, t.id) > t.quantity
  ) then
    raise exception 'sold_out';
  end if;
  return added;
end;
$$;

-- ---------- lists and figures ----------

create function public.event_guests(target_event uuid)
returns table (
  attendee_id uuid, order_id uuid, name text, email text, company text, ticket text, source text,
  payment public.payment_state, due_minor bigint, currency text, checked_in_at timestamptz, created_at timestamptz
)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_role(private.event_org(target_event), '{owner,manager,finance,door_staff,volunteer}');
  return query
    select a.id, o.id, a.name, a.email, a.company, t.name, o.source, o.payment,
      case when o.payment = 'due' then o.total_minor else 0 end, o.currency, c.checked_in_at, a.created_at
    from public.attendees a
    join public.orders o on o.id = a.order_id
    join public.ticket_types t on t.id = a.ticket_type_id
    left join public.check_ins c on c.attendee_id = a.id
    where a.event_id = target_event and o.status = 'confirmed'
    order by a.created_at desc, o.id, a.position;
end;
$$;

/** Counts for every event of the caller's organisation. Money is only given to money roles. */
create function public.event_stats()
returns table (event_id uuid, registered integer, checked_in integer, collected_minor bigint, due_minor bigint, tickets jsonb)
language sql stable security definer set search_path = '' as $$
  select
    e.id,
    private.booked(e.id),
    (select count(*)::integer from public.check_ins c
       join public.attendees a on a.id = c.attendee_id
       join public.orders o on o.id = a.order_id
       where c.event_id = e.id and o.status = 'confirmed'),
    case when private.has_role(e.organization_id, '{owner,manager,finance}') then
      coalesce((select sum(o.total_minor) from public.orders o where o.event_id = e.id and o.status = 'confirmed' and o.payment = 'paid'), 0)::bigint end,
    case when private.has_role(e.organization_id, '{owner,manager,finance}') then
      coalesce((select sum(o.total_minor) from public.orders o where o.event_id = e.id and o.status = 'confirmed' and o.payment = 'due'), 0)::bigint end,
    coalesce((select jsonb_object_agg(t.id, private.booked(e.id, t.id)) from public.ticket_types t where t.event_id = e.id), '{}'::jsonb)
  from public.events e
  where private.is_member(e.organization_id);
$$;

-- ---------- public page: places left ----------

create or replace function public.get_public_event(event_slug text)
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
    'registration_open', e.status <> 'ended' and e.ends_at > now(),
    'tickets', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', t.id, 'name', t.name, 'price_minor', t.price_minor, 'currency', t.currency,
        'left', greatest(0, least(t.quantity - private.booked(e.id, t.id), e.capacity - private.booked(e.id)))
      ) order by t.created_at, t.id)
      from public.ticket_types t where t.event_id = e.id
    ), '[]'::jsonb)
  )
  from public.events e
  join public.organizations o on o.id = e.organization_id
  where e.slug = event_slug and e.status <> 'draft' and e.visibility in ('public', 'unlisted');
$$;

-- ---------- who may call what ----------

revoke execute on function
  private.booked(uuid, uuid), private.require_role(uuid, public.org_role[]), private.guard_capacity(), private.guard_ticket()
  from public;

revoke execute on function
  public.register_for_event(text, text, text, jsonb, text, text),
  public.get_ticket(text),
  public.check_in(uuid, text, uuid, boolean),
  public.set_paid(uuid, boolean),
  public.cancel_order(uuid),
  public.import_attendees(uuid, jsonb),
  public.event_guests(uuid),
  public.event_stats()
  from public, anon, authenticated;

grant execute on function public.register_for_event(text, text, text, jsonb, text, text) to service_role;
grant execute on function public.get_ticket(text) to anon, authenticated;
grant execute on function
  public.check_in(uuid, text, uuid, boolean),
  public.set_paid(uuid, boolean),
  public.cancel_order(uuid),
  public.import_attendees(uuid, jsonb),
  public.event_guests(uuid),
  public.event_stats()
  to authenticated;
