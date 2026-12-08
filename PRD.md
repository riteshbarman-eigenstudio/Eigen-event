# Eigen Event: product requirements (backend phase)

Status: **Phase 1 built and tested locally (8 Dec 2026). Not deployed.** Product scope and long-term plan are in [docs/PLAN.md](docs/PLAN.md). This document covers the next stage: turning the browser-only demo into a working app.

## Goal

An organiser creates an event, publishes it, and a guest on another device opens the link and registers.

## User roles

| Role | Can |
|---|---|
| Owner | Everything |
| Manager | Event content, not billing |
| Finance | Orders, payouts, refunds |
| Door staff | Scan and check in only |
| Volunteer | Read agenda and attendees |
| Guest (no account) | View published events, register, see own ticket |

## Core data

| Table | Key fields |
|---|---|
| `organization` | name |
| `user`, `membership` | email; organisation, role |
| `event` | organisation, slug (unique), name, description, category, language, tags, thumbnail, format, venue, starts_at, ends_at, time zone, capacity, status (draft, on-sale, live, ended), visibility |
| `ticket_type` | event, name, price in paise, currency, quantity |
| `order`, `order_item` | event, buyer, email, status; ticket type, quantity, unit price |
| `attendee` | order, name, email, company, ticket type |
| `check_in` | attendee (unique), time, staff member |
| `campaign` | event, subject, body, sent_at |

Money is stored as integers. Times are stored in UTC.

## API (draft)

| Endpoint | Who |
|---|---|
| `GET, POST /api/events` | member; Owner or Manager to create |
| `GET, PATCH /api/events/:id` | member; Owner or Manager to edit |
| `POST /api/events/:id/publish` | Owner, Manager |
| `GET, POST /api/events/:id/tickets` | member; Owner or Manager to add |
| `GET /api/public/events/:slug` | anyone, subject to visibility |
| `POST /api/public/events/:slug/registrations` | anyone, rate limited |
| `GET /api/events/:id/attendees` | member |
| `POST /api/events/:id/check-ins` | Owner, Manager, Door staff |
| `POST /api/events/:id/campaigns` | Owner, Manager |

## Edge cases that must have tests

- Two guests take the last ticket at the same moment: only one succeeds.
- Registrations exceed the ticket quantity or the event capacity.
- Registration on a draft or ended event.
- A private event opened by someone who was not invited.
- A member of one organisation requests another organisation's data.
- The same ticket is scanned twice.
- Two events ask for the same slug.
- End time before start time.
- Malformed or oversized input, including CSV import.
- Names starting with `=`, `+`, `-` or `@` in a CSV export (spreadsheet formula injection).

## Task checklist

**Phase 0: decisions**
- [x] Database: PostgreSQL on Supabase
- [x] Login: Supabase Auth, email and password
- [x] Payment provider: Razorpay first
- [x] Hosting: Vercel

**Phase 1: foundation**
- [x] Schema, migrations, seed data, test database
- [x] Login, organisations, roles, team invites

Phase 1 created `profiles`, `organizations`, `memberships`, `invitations`, `events` and `ticket_types`. Order, attendee, check-in and campaign tables come with Phase 3. One account belongs to one organisation. Event permissions are enforced in the database but have no screens until Phase 2.

**Before deploying:** create a hosted Supabase project, set the two environment variables, push the migrations (never the seed), copy the email templates, set the site address and connect an email sender.

**Phase 2: events people can share**
- [ ] Save and edit events, including end time, category, language, tags, description, thumbnail
- [ ] Server-rendered public page; enforce visibility
- [ ] Per-event Open Graph tags; LinkedIn, WhatsApp and Facebook share links

**Phase 3: registration and the door**
- [ ] Registrations with capacity limits, ticket emails
- [ ] Payments
- [ ] Saved check-ins; mark events ended

**Phase 4: event website**
- [ ] Themes and editable pages
- [ ] Agenda, speakers, sponsors

**Later:** exhibitors, gallery, discussion, networking, multiple languages.

## Today's gaps

Found by reading the code on 8 Dec 2026:

- Event data is stored in one browser, so a shared event link does not open elsewhere, and every account on that browser sees the same events.
- "Save changes" in event settings does nothing.
- Visibility is chosen but never enforced.
- Paid tickets are registered without payment.
- The registration function does not check quantity, capacity or event status.
- Check-ins are not saved, and nothing marks an event ended.
- Integration buttons do nothing.
- Traffic sources are sample data.
- CSV export does not neutralise spreadsheet formulas.
