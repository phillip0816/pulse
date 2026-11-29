-- Pulse v1 schema.
-- Every rule that matters lives here, in row-level security (RLS) policies
-- and small helper functions. The app is just a client; it cannot bypass them.

-- ───────────────────────────── Tables ─────────────────────────────

-- "users" in the brief. Supabase keeps login data in auth.users;
-- this is the public profile, one row per auth user (same id).
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  name        text not null default '' check (char_length(name) <= 60),
  photo_url   text,
  city        text,                 -- city key, e.g. 'madrid', 'cdmx' (see src/lib/cities.ts)
  activity    text not null default 'running',
  pace_sec_km int check (pace_sec_km between 120 and 1200), -- 330 = 5:30 min/km
  created_at  timestamptz not null default now()
);

create table public.groups (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (char_length(name) between 3 and 80),
  activity      text not null default 'running',  -- not hard-coded: hiking, cycling… later
  city          text not null,
  area          text not null default '',
  timezone      text not null,                    -- IANA zone of the city, for showing times
  lat           double precision,                 -- optional, only for "sort by distance"
  lng           double precision,
  description   text not null default '',
  admin_id      uuid not null references public.profiles (id) on delete cascade,
  price_cents   int  not null default 0 check (price_cents >= 0),
  currency      text not null default 'EUR',
  min_attended  int  not null default 0 check (min_attended >= 0), -- join gate
  fixed_info    text not null default '',         -- admin's pinned info (replaces chat)
  contact_phone text not null default '',         -- hidden: read only via group_contact()
  created_at    timestamptz not null default now()
);
create index on public.groups (city);

create table public.memberships (
  user_id   uuid not null references public.profiles (id) on delete cascade,
  group_id  uuid not null references public.groups (id) on delete cascade,
  role      text not null default 'member' check (role in ('admin', 'member')),
  joined_at timestamptz not null default now(),
  primary key (user_id, group_id)
);
create index on public.memberships (group_id);

create table public.sessions (
  id            uuid primary key default gen_random_uuid(),
  group_id      uuid not null references public.groups (id) on delete cascade,
  starts_at     timestamptz not null,
  meeting_point text not null,
  distance_km   numeric(5,1) check (distance_km > 0),
  pace_sec_km   int check (pace_sec_km between 120 and 1200),
  capacity      int check (capacity > 0),          -- null = no limit
  what_to_bring text not null default '',
  price_cents   int not null default 0 check (price_cents >= 0),
  created_at    timestamptz not null default now()
);
create index on public.sessions (group_id, starts_at);

create table public.rsvps (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  session_id uuid not null references public.sessions (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, session_id)
);
create index on public.rsvps (session_id);

create table public.attendance (
  user_id      uuid not null references public.profiles (id) on delete cascade,
  session_id   uuid not null references public.sessions (id) on delete cascade,
  confirmed_at timestamptz not null default now(),
  primary key (user_id, session_id)
);

-- ───────────────────────────── Helpers ─────────────────────────────
-- "security definer" functions run with the owner's rights, so policies can
-- call them without recursing into the RLS of the table they protect.

create function public.is_group_admin(gid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.groups g where g.id = gid and g.admin_id = auth.uid());
$$;

create function public.is_member(gid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.memberships m where m.group_id = gid and m.user_id = auth.uid());
$$;

-- How many sessions a user has confirmed attending. Drives the join gate.
create function public.attended_count(uid uuid) returns int
language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.attendance a where a.user_id = uid;
$$;

create function public.rsvp_count(sid uuid) returns int
language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.rsvps r where r.session_id = sid;
$$;

-- The attendance window: from start time until 3 hours after, by the DB clock.
create function public.in_attendance_window(sid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.sessions s
    where s.id = sid and now() >= s.starts_at and now() <= s.starts_at + interval '3 hours'
  );
$$;

-- The admin's phone, only for members of the group (null for everyone else).
create function public.group_contact(gid uuid) returns text
language sql stable security definer set search_path = '' as $$
  select g.contact_phone from public.groups g
  where g.id = gid and public.is_member(gid);
$$;

-- ───────────────────────────── Triggers ─────────────────────────────

-- Every new sign-up gets an (empty) profile; onboarding fills it in.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- The creator of a group becomes its admin member automatically.
create function public.handle_new_group() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.memberships (user_id, group_id, role) values (new.admin_id, new.id, 'admin');
  return new;
end $$;
create trigger on_group_created after insert on public.groups
  for each row execute function public.handle_new_group();

-- ───────────────────────────── Security (RLS) ─────────────────────────────
-- The app requires sign-in, so only the "authenticated" role gets access.

alter table public.profiles    enable row level security;
alter table public.groups      enable row level security;
alter table public.memberships enable row level security;
alter table public.sessions    enable row level security;
alter table public.rsvps       enable row level security;
alter table public.attendance  enable row level security;

revoke all on public.profiles, public.groups, public.memberships,
              public.sessions, public.rsvps, public.attendance from anon;

-- profiles: everyone signed in can read; you edit only your own.
create policy "read profiles" on public.profiles for select to authenticated using (true);
create policy "edit own profile" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- groups: readable by all signed-in users, EXCEPT the contact_phone column.
-- RLS hides rows, not columns, so we use column privileges for the phone.
revoke select on public.groups from authenticated;
grant select (id, name, activity, city, area, timezone, lat, lng, description, admin_id,
              price_cents, currency, min_attended, fixed_info, created_at)
  on public.groups to authenticated;
create policy "read groups" on public.groups for select to authenticated using (true);
create policy "create own group" on public.groups for insert to authenticated
  with check (admin_id = auth.uid());
create policy "admin edits group" on public.groups for update to authenticated
  using (admin_id = auth.uid()) with check (admin_id = auth.uid());
create policy "admin deletes group" on public.groups for delete to authenticated
  using (admin_id = auth.uid());

-- memberships: readable (member counts). You join/leave only yourself.
-- THE JOIN GATE: joining fails unless your attended sessions >= the group's minimum.
create policy "read memberships" on public.memberships for select to authenticated using (true);
create policy "join group (gated)" on public.memberships for insert to authenticated
  with check (
    user_id = auth.uid()
    and role = 'member'
    and public.attended_count(auth.uid()) >=
        (select g.min_attended from public.groups g where g.id = group_id)
  );
create policy "leave group" on public.memberships for delete to authenticated
  using (user_id = auth.uid() and role = 'member'); -- the admin cannot leave their own group

-- sessions: readable; only the group's admin creates, edits or deletes.
create policy "read sessions" on public.sessions for select to authenticated using (true);
create policy "admin creates sessions" on public.sessions for insert to authenticated
  with check (public.is_group_admin(group_id));
create policy "admin edits sessions" on public.sessions for update to authenticated
  using (public.is_group_admin(group_id)) with check (public.is_group_admin(group_id));
create policy "admin deletes sessions" on public.sessions for delete to authenticated
  using (public.is_group_admin(group_id));

-- rsvps ("Voy"): readable (who is coming). Only yourself, only as a member,
-- only before the session starts, and only while there is room.
create policy "read rsvps" on public.rsvps for select to authenticated using (true);
create policy "rsvp myself" on public.rsvps for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.sessions s
      where s.id = session_id
        and s.starts_at > now()
        and public.is_member(s.group_id)
        and (s.capacity is null or public.rsvp_count(s.id) < s.capacity)
    )
  );
create policy "cancel my rsvp" on public.rsvps for delete to authenticated
  using (
    user_id = auth.uid()
    and exists (select 1 from public.sessions s where s.id = session_id and s.starts_at > now())
  );

-- attendance: you see your own; the admin sees their sessions'.
-- THE ATTENDANCE WINDOW: only with an RSVP, only from start until 3h after.
create policy "read attendance" on public.attendance for select to authenticated
  using (
    user_id = auth.uid()
    or exists (select 1 from public.sessions s where s.id = session_id and public.is_group_admin(s.group_id))
  );
create policy "confirm my attendance" on public.attendance for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.rsvps r where r.session_id = attendance.session_id and r.user_id = auth.uid())
    and public.in_attendance_window(session_id)
  );
-- The confirmation time is always the server's, never the phone's.
create function public.stamp_attendance() returns trigger
language plpgsql as $$
begin
  new.confirmed_at := now();
  return new;
end $$;
create trigger attendance_stamp before insert on public.attendance
  for each row execute function public.stamp_attendance();

-- ───────────────────────────── Profile photos ─────────────────────────────
-- Public bucket; each user writes only inside a folder named after their id.
insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true)
  on conflict (id) do nothing;
create policy "upload own avatar" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "replace own avatar" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "see own avatar" on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
