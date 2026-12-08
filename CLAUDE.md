# Eigen Event

Event management web app: Next.js (App Router), TypeScript, Tailwind v4, Untitled UI. Login, organisations, roles, events, tickets, registrations and check-ins run on Supabase. Only the Messaging screen is still a browser demo (`src/lib/store.ts`). There are no online payments yet.

Read before working: [PRD.md](PRD.md) (what to build), [DESIGN.md](DESIGN.md) (how it looks), [docs/PLAN.md](docs/PLAN.md) (full product plan and folder structure).

## Commands

- `npm run dev` - dev server on port 3000
- `npm test` - unit tests (Vitest)
- `npm run typecheck`
- `npm run build`

Database (needs Docker running):

- `npx supabase start` / `npx supabase stop` - local database, auth and test inbox (http://127.0.0.1:54324)
- `npm run test:db` - integration tests against the local database
- `npm run db:reset` - rebuild from migrations and seed (deletes local data)
- `npm run db:types` - regenerate `src/types/database.ts` after a schema change

First run: copy `.env.example` to `.env.local` and fill in both keys. Seed logins are described in `supabase/seed.sql`.

## Auth and data access

- Check the session with `getClaims()`, never `getSession()`, on the server.
- Event reads and writes go through `src/lib/events/service.ts`; forms call the actions in `src/lib/events/actions.ts`.
- Bookings, guests and check-ins go through `src/lib/registrations/`. Their tables have no direct write access: change data only through the database functions, which check the caller's role.
- The secret-key client (`src/lib/supabase/admin.ts`) skips row-level security. Use it for booking only.
- Reading many rows: use `allRows` (`src/lib/utils/all-rows.ts`); the database silently stops at 1,000.
- Anything signed-out visitors or crawlers see comes from `loadPublicEvent`, never from the tables.
- Server pages call `requireMembership()`. Actions check `can(role, permission)`; row-level security is the real guard, so every new table needs policies and tests.
- A schema change is a new file in `supabase/migrations/`. Do not edit one that has been deployed.

## Code structure

- Import direction: `app` -> `components/pages` -> `components/sections` and `components/layout` -> `vendor`. Never the reverse.
- Files in `app/` load data and wrap a page component. No UI there.
- Business logic lives in `src/lib/`, not in components.
- Files are kebab-case.

## Design

Follow [DESIGN.md](DESIGN.md) strictly. In particular: no gradient buttons, no stock hero illustrations, no purple or other accents unless DESIGN.md lists them, no hard-coded colours or sizes in components.

## Testing

A task is not done until `npm test` and `npm run typecheck` pass.

- Every utility and service function has Vitest unit tests, in a `*.test.ts` file next to it.
- Every API route and database mutation has an integration test against a test database (applies once the backend exists).
- For each feature: write the failing test, implement until it passes, then run the whole suite.
- Fix a bug by first writing a test that shows it.
- Check UI changes in a real browser at desktop and phone widths.
- Never weaken or delete a test to make it pass.

## Backend work

Plan first and get the plan approved before writing code. Validate all input on the server. Check on every query that the data belongs to the signed-in organisation. Do not commit keys or `.env` files.
