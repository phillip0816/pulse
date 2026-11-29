# Pulse — build prompt

You are building Pulse with me, from an empty folder to a working first version. I am building it with a few friends, so keep running costs near zero and the code easy to read. Read the whole brief first, then follow "How to work".

## What we're building

Pulse is a sports social network for doing activities with other people instead of alone. Organizers create public groups and post sessions, and anyone nearby can join with one tap.

We start with one niche: running clubs, like the groups that run on Reforma in Mexico City or the running clubs in Spain. Hiking, cycling, kayak and football come later, so no code should assume the activity is always running.

Who it is for:

- **The newcomer.** Someone who just arrived in a city, knows nobody, and wants a group to go out with this week. Design for this person first.
- **The runner who does not want to train alone** and wants a group at their pace.
- **The organizer** who runs a club and needs one place to publish sessions and see who is coming.

The core loop: find a group near me, join it, see the next session, show up, confirm I was there. My attendance history grows, and that history gets me into groups that require it.

## v1 scope

Build exactly these eight things:

1. **Accounts and profile.** Sign up and sign in. A profile has name, photo, city and usual running pace.
2. **Discover.** A list of groups in my city, filtered by activity, day and pace. I can switch city at any time. When nothing matches, show an empty state with a "Crear tu grupo" button.
3. **Group page.** Description, activity, city and area, admin, price, member count, upcoming sessions, the admin's fixed info, and a WhatsApp button to contact the admin.
4. **Create a group and its sessions** (admin). A session has date and time, meeting point, distance, pace, capacity, what to bring and price. A "repeat weekly" option creates the next four sessions.
5. **Join and RSVP.** Join or leave a group with one tap. Tap "Voy" on a session to say I am coming. The admin sees the list of who is coming.
6. **Attendance.** Each attendee confirms with a button; the admin never takes roll call. The button works only for people who tapped "Voy", from the start time until three hours after.
7. **History and credibility.** My profile shows the sessions I attended. A group can require a minimum number of attended sessions to join, and shows my progress toward it.
8. **My Groups.** The groups I joined or created, with my next sessions on top.

## Not in v1

Leave these out, and keep the design open for them:

- **In-app chat.** Groups talk on WhatsApp. The admin's fixed info and a WhatsApp button replace chat.
- **Payments.** Groups can be free or paid. Later the organizer earns the money and Pulse keeps a percentage. For now, store and show the price only.
- **Safety features.** Public meeting points, limits on late-night sessions and safe zones come in a later phase.
- **Map view, push notifications, native apps and automatic pace matching.**

## Screens

The app has a bottom tab bar with four tabs: **Descubrir**, **Mis Grupos**, **Crear** and **Perfil**.

Behind the tabs sit the group page, the session page, sign-in, and a three-step onboarding: name, city, then activity and pace.

All interface text is in Spanish. Keep every string in one file so English can be added later for travelers.

## Data model

Six tables carry v1:

- **users:** name, photo, city, pace.
- **groups:** name, activity, city, area, description, admin, price, minimum attended sessions to join, fixed info, contact phone.
- **memberships:** user, group, role (admin or member), joined date.
- **sessions:** group, start time, meeting point, distance, pace, capacity, what to bring, price.
- **rsvps:** user, session.
- **attendance:** user, session, confirmed time.

The database itself must enforce these rules, never the client alone:

- Only a group's admin edits the group and its sessions.
- A user changes only their own profile, RSVPs and attendance.
- Joining a gated group fails unless the user has enough attended sessions.
- Attendance is accepted only inside the time window and only with an RSVP.

## Stack and constraints

- **Mobile-first web app**, installable as a PWA. It must feel right on iOS Safari and Android Chrome; desktop is secondary.
- **React, TypeScript and Vite** on the front end.
- **Supabase** for the database, sign-in and row-level security. No custom server.
- **Running cost near zero.** Stay inside free tiers and tell me before adding anything paid.
- **Location.** Ask for the city at onboarding. Use browser location only to sort by distance, and only if the user allows it.
- **Seed data.** Eight invented running groups across Madrid and Mexico City, so Discover is never empty in development.
- **Tests.** Unit tests for the join gate and the attendance window, plus one end-to-end test of the core loop.
- **Versions.** Use current stable versions and check the official docs instead of relying on memory.

## Design direction

Pulse should feel like a native iOS app, not a website.

- Bottom tabs with a smooth cross-fade between them, big touch targets, and one primary action per screen.
- A session card must be readable in two seconds: when, where, pace, and how many are going.
- Before building screens, show me two visual directions (palette, type, card style) and let me pick one.
- Avoid the generic template look. This is a sports app and it should feel alive.

## How to work

Before writing any code, ask me the open questions at the end, then send a short plan. Wait for my OK.

Build in six milestones. After each one, run the app, check it on a phone-sized screen, show me what works, and commit.

1. Project setup, database schema with security rules, sign-in, seed data.
2. Discover, group page, join.
3. Create group and sessions.
4. RSVP, attendance, history and the join gate.
5. Empty, loading and error states, PWA install, tests.
6. Deploy to a public URL. Ask me which host.

Working rules:

- If the frontend-design and webapp-testing skills are installed, use them. The first is for every screen; the second is for clicking through each flow in a real browser before you call a milestone done.
- Never say something works without running it. If something fails or you are unsure, say so.
- Keep the code simple and explain your main choices in a few lines. I want to understand this codebase.
- Keep a short README: how to run it, environment variables, what is built, what is next.

## Definition of done

v1 is done when all of this works on a phone, at a public URL:

- A new user signs up, sees groups in their city, joins one and taps "Voy" on a session.
- After the session starts, they confirm attendance and see it in their history.
- With enough attended sessions, they get into a group that requires history.
- An admin creates a group, adds sessions and sees who is coming.

## Ask me before you start

These five decisions are still open. Ask me each one, and use the default if I answer "default".

1. **Tabs.** Are Descubrir, Mis Grupos, Crear and Perfil the right four? Default: yes.
2. **Stack.** Is React, TypeScript, Vite and Supabase fine, or do I want something else? Default: fine.
3. **Launch city.** Seed data for Madrid, Mexico City or both? Default: both.
4. **Admin's phone.** Visible to group members only, or to everyone? Default: members only.
5. **Old prototype.** I have an earlier Pulse prototype, built with Vite, with Mis Grupos and Descubrir tabs. If I give you that folder, read it first and tell me what to keep. Default: start fresh.
