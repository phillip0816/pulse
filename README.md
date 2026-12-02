# Pulse

**Live:** https://pulse-runs.pages.dev

A social app for doing sports with other people instead of alone. Find a running group near you, join it, tap **"Voy"** ("I'm going") on a session, show up, and confirm your attendance. Your attendance history builds credibility that unlocks groups with entry requirements.

Built mobile-first as an installable PWA for runners in Mexico City and Spain (the interface is in Spanish).

**Stack:** React 19 · TypeScript · Vite · Supabase (Postgres, Auth, Row-Level Security) · Vitest · Playwright · Cloudflare Pages

## Highlights

- **No custom backend.** All business rules are enforced in Postgres with row-level security and SQL functions, not just in the UI:
  - only a group's admin can edit the group and its sessions;
  - users can change only their own profile, RSVPs and attendance;
  - joining a group with an entry requirement fails unless you've attended enough sessions;
  - attendance is accepted only with a prior RSVP, from start time up to 3 hours later (server clock);
  - an admin's phone number is visible only to group members.
- **Tested at three levels:** unit tests for the app logic, security tests against the real database (they create and delete test users), and an end-to-end test of the full loop on Android Chrome and iPhone Safari (WebKit).
- **Installable PWA that works offline:** the app shell, icons and fonts are cached on the phone; Supabase data is never cached, so it's always fresh.
- **Activity-agnostic data model:** running is the first niche, but nothing assumes the activity is always running.

## Features

1. Accounts and profile (name, photo, city, usual pace)
2. Discover groups in your city, filtered by activity, day and pace
3. Group page with upcoming sessions and a WhatsApp button to contact the admin
4. Create groups and sessions, with a "repeat weekly" option
5. Join/leave and RSVP with one tap; admins see who's coming
6. Self-confirmed attendance (no roll call)
7. Attendance history and minimum-attendance entry requirements
8. My Groups, with your next sessions on top

## Run it locally

```bash
npm install
cp .env.example .env      # fill in the values (see below)
npm run dev               # http://localhost:5173 — open it in your browser's mobile view
```

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Type-checks and builds `dist/` |
| `npm run preview` | Serves the production build (to test the PWA and offline mode) |
| `npm test` | Unit tests: entry requirement, attendance window, session button state, filters, local times |
| `npm run test:db` | Security tests against the real database |
| `npm run test:e2e` | Full loop on Android (Chrome) and iPhone (Safari/WebKit). First time: `npx playwright install chromium webkit` |
| `npm run deploy` | Builds and publishes to Cloudflare Pages. First time: `npx wrangler login` |

### Environment variables (`.env`, never committed)

| Variable | Used by |
|---|---|
| `VITE_SUPABASE_URL` | App (browser): Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | App (browser): public key; security comes from RLS |
| `SUPABASE_ACCESS_TOKEN` | Local scripts only (`scripts/db.mjs`, `test:db`). **Secret** |
| `SUPABASE_PROJECT_REF` | Local scripts only: project ID |

## Database

- `supabase/migrations/`: the schema and **all security rules**. To change something, add a new migration; never edit one that was already applied.
- `supabase/seed.sql`: 8 fictional groups (4 in Madrid, 4 in Mexico City) with sessions for 4 weeks.
- Apply SQL to the project: `node --env-file=.env scripts/db.mjs path/to/file.sql`

## Project structure

```
src/
  i18n/es.ts        all interface text (ready for more languages)
  styles.css        "Dorsal" design tokens and base styles
  lib/              Supabase client, cities, activities, formatting, rules
  auth/             session and user profile
  components/       reusable pieces (tab bar…)
  pages/            one screen per file
tests/db/           database security tests
tests/e2e/          end-to-end tests (Playwright)
scripts/db.mjs      runs SQL against the project
```

## Status

- [x] Milestone 1: project setup, secure schema, sign-in, onboarding, seed data
- [x] Milestone 2: Discover, group page, join and leave
- [x] Milestone 3: create groups and sessions
- [x] Milestone 4: RSVP, attendance, history and entry requirements
- [x] Milestone 5: empty/loading/error states, PWA, tests
- [x] Milestone 6: public deploy on Cloudflare Pages

Out of scope for v1: chat (WhatsApp is used instead), payments (prices are display-only), map, push notifications and native apps.
