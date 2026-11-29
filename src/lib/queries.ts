// All reads and writes the screens use, in one place.
// Note: groups are always selected with GROUP_COLS, never "*": the
// contact_phone column is closed by the database and "*" would be refused.
import { supabase } from './supabase'
import type { Group, Session, SessionWithCount } from './types'

export const GROUP_COLS =
  'id, name, activity, city, area, timezone, lat, lng, description, admin_id, price_cents, currency, min_attended, fixed_info'
const SESSION_COLS = 'id, group_id, starts_at, meeting_point, distance_km, pace_sec_km, capacity, what_to_bring, price_cents'

export type GroupSummary = Group & { members: number; sessions: SessionWithCount[] }
export type GroupDetail = GroupSummary & { admin: { name: string; photo_url: string | null } | null }

type CountRow = { count: number }[]
type RawSession = Omit<SessionWithCount, 'going'> & { rsvps: CountRow }

function withCounts(raw: RawSession[]): SessionWithCount[] {
  return raw.map(({ rsvps, ...s }) => ({ ...s, going: rsvps[0]?.count ?? 0 }))
}

/** Groups in a city, each with member count and its upcoming sessions (soonest first). */
export async function fetchGroupsInCity(city: string): Promise<GroupSummary[]> {
  const { data, error } = await supabase
    .from('groups')
    .select(`${GROUP_COLS}, memberships(count), sessions(${SESSION_COLS}, rsvps(count))`)
    .eq('city', city)
    .gte('sessions.starts_at', new Date().toISOString())
    .order('starts_at', { referencedTable: 'sessions' })
  if (error) throw error
  return (data ?? []).map(({ memberships, sessions, ...g }) => ({
    ...(g as Group),
    members: (memberships as CountRow)[0]?.count ?? 0,
    sessions: withCounts(sessions as RawSession[]),
  }))
}

export async function fetchGroup(id: string): Promise<GroupDetail | null> {
  const { data, error } = await supabase
    .from('groups')
    // "!groups_admin_id_fkey": groups reach profiles two ways (admin_id and via
    // memberships), so we name the admin relationship explicitly.
    .select(`${GROUP_COLS}, admin:profiles!groups_admin_id_fkey(name, photo_url), memberships(count), sessions(${SESSION_COLS}, rsvps(count))`)
    .eq('id', id)
    // Upcoming sessions plus ones still inside the 3-hour attendance window,
    // so people can confirm and the admin can see who came.
    .gte('sessions.starts_at', new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString())
    .order('starts_at', { referencedTable: 'sessions' })
    .maybeSingle()
  if (error) throw error
  if (!data) return null
  const { memberships, sessions, admin, ...g } = data
  return {
    ...(g as Group),
    admin: admin as unknown as GroupDetail['admin'],
    members: (memberships as CountRow)[0]?.count ?? 0,
    sessions: withCounts(sessions as RawSession[]),
  }
}

/** My role in a group, or null if I'm not a member. */
export async function fetchMyRole(groupId: string, userId: string): Promise<'admin' | 'member' | null> {
  const { data, error } = await supabase
    .from('memberships')
    .select('role')
    .eq('group_id', groupId)
    .eq('user_id', userId)
    .maybeSingle()
  if (error) throw error
  return (data?.role as 'admin' | 'member') ?? null
}

export async function fetchAttendedCount(userId: string): Promise<number> {
  const { data, error } = await supabase.rpc('attended_count', { uid: userId })
  if (error) throw error
  return data ?? 0
}

/** The admin's phone. The database returns null unless I'm a member. */
export async function fetchGroupContact(groupId: string): Promise<string | null> {
  const { data, error } = await supabase.rpc('group_contact', { gid: groupId })
  if (error) throw error
  return data || null
}

export async function joinGroup(groupId: string, userId: string) {
  const { error } = await supabase.from('memberships').insert({ group_id: groupId, user_id: userId })
  if (error) throw error
}

export async function leaveGroup(groupId: string, userId: string) {
  const { error } = await supabase.from('memberships').delete().eq('group_id', groupId).eq('user_id', userId)
  if (error) throw error
}

export async function updateMyCity(userId: string, city: string) {
  const { error } = await supabase.from('profiles').update({ city }).eq('id', userId)
  if (error) throw error
}

// ───────── Admin: groups and sessions ─────────
// The database only lets the group's admin write these (see the migration).

export type GroupInput = Omit<Group, 'id' | 'admin_id'> & { contact_phone: string }
export type SessionInput = Omit<Session, 'id'>

export async function createGroup(input: GroupInput, adminId: string): Promise<string> {
  const { data, error } = await supabase.from('groups').insert({ ...input, admin_id: adminId }).select('id').single()
  if (error) throw error
  return data.id
}

export async function updateGroup(id: string, input: GroupInput) {
  const { error } = await supabase.from('groups').update(input).eq('id', id)
  if (error) throw error
}

export async function createSessions(rows: SessionInput[]) {
  const { error } = await supabase.from('sessions').insert(rows)
  if (error) throw error
}

export async function deleteSession(id: string) {
  const { error } = await supabase.from('sessions').delete().eq('id', id)
  if (error) throw error
}

/** Groups I organize (for the Crear tab). */
export async function fetchMyAdminGroups(userId: string): Promise<Pick<Group, 'id' | 'name' | 'area' | 'city'>[]> {
  const { data, error } = await supabase.from('groups').select('id, name, area, city').eq('admin_id', userId).order('created_at')
  if (error) throw error
  return data ?? []
}

// ───────── RSVP ("Voy"), attendance and history ─────────

export type Attendee = { user_id: string; name: string; photo_url: string | null; confirmed: boolean }
export type SessionDetail = SessionWithCount & {
  group: Pick<Group, 'id' | 'name' | 'area' | 'timezone' | 'currency' | 'admin_id'>
  attendees: Attendee[]
}

export async function fetchSession(id: string): Promise<SessionDetail | null> {
  const { data, error } = await supabase
    .from('sessions')
    .select(`${SESSION_COLS}, group:groups(id, name, area, timezone, currency, admin_id),
             rsvps(user_id, created_at, profile:profiles(name, photo_url)), attendance(user_id)`)
    .eq('id', id)
    .order('created_at', { referencedTable: 'rsvps' })
    .maybeSingle()
  if (error) throw error
  if (!data) return null
  const { rsvps, attendance, group, ...s } = data as unknown as Session & {
    group: SessionDetail['group']
    rsvps: { user_id: string; profile: { name: string; photo_url: string | null } }[]
    attendance: { user_id: string }[] // only rows I may see: mine, or all if I'm the admin
  }
  const confirmed = new Set(attendance.map((a) => a.user_id))
  return {
    ...s,
    group,
    going: rsvps.length,
    attendees: rsvps.map((r) => ({ user_id: r.user_id, name: r.profile.name, photo_url: r.profile.photo_url, confirmed: confirmed.has(r.user_id) })),
  }
}

/** Which of these sessions I tapped "Voy" on. */
export async function fetchMyRsvps(userId: string, sessionIds: string[]): Promise<Set<string>> {
  if (sessionIds.length === 0) return new Set()
  const { data, error } = await supabase.from('rsvps').select('session_id').eq('user_id', userId).in('session_id', sessionIds)
  if (error) throw error
  return new Set((data ?? []).map((r) => r.session_id))
}

export async function rsvp(sessionId: string, userId: string) {
  const { error } = await supabase.from('rsvps').insert({ session_id: sessionId, user_id: userId })
  if (error) throw error
}

export async function cancelRsvp(sessionId: string, userId: string) {
  const { error } = await supabase.from('rsvps').delete().eq('session_id', sessionId).eq('user_id', userId)
  if (error) throw error
}

/** "Fui": the database accepts it only with an RSVP and inside the 3-hour window. */
export async function confirmAttendance(sessionId: string, userId: string) {
  const { error } = await supabase.from('attendance').insert({ session_id: sessionId, user_id: userId })
  if (error) throw error
}

export type HistoryItem = {
  session_id: string
  confirmed_at: string
  starts_at: string
  meeting_point: string
  distance_km: number | null
  group_name: string
  group_id: string
  timezone: string
}

/** Sessions I confirmed attending, newest first. */
export async function fetchHistory(userId: string): Promise<HistoryItem[]> {
  const { data, error } = await supabase
    .from('attendance')
    .select('session_id, confirmed_at, session:sessions(starts_at, meeting_point, distance_km, group:groups(id, name, timezone))')
    .eq('user_id', userId)
    .order('confirmed_at', { ascending: false })
  if (error) throw error
  type Row = { session_id: string; confirmed_at: string; session: { starts_at: string; meeting_point: string; distance_km: number | null; group: { id: string; name: string; timezone: string } } }
  return ((data ?? []) as unknown as Row[]).map((r) => ({
    session_id: r.session_id,
    confirmed_at: r.confirmed_at,
    starts_at: r.session.starts_at,
    meeting_point: r.session.meeting_point,
    distance_km: r.session.distance_km,
    group_name: r.session.group.name,
    group_id: r.session.group.id,
    timezone: r.session.group.timezone,
  }))
}

export type MyNextSession = SessionWithCount & {
  group: Pick<Group, 'id' | 'name' | 'area' | 'timezone' | 'currency'>
  attended: boolean
}

/** Sessions I said "Voy" to that haven't closed yet (start + 3h is still ahead), soonest first. */
export async function fetchMyNextSessions(userId: string): Promise<MyNextSession[]> {
  const openSince = new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString()
  const { data, error } = await supabase
    .from('rsvps')
    .select(`session:sessions!inner(${SESSION_COLS}, group:groups(id, name, area, timezone, currency), rsvps(count), attendance(user_id))`)
    .eq('user_id', userId)
    .gte('session.starts_at', openSince)
  if (error) throw error
  type Row = { session: Session & { group: MyNextSession['group']; rsvps: CountRow; attendance: { user_id: string }[] } }
  return ((data ?? []) as unknown as Row[])
    .map(({ session: { rsvps, attendance, ...s } }) => ({
      ...s,
      going: rsvps[0]?.count ?? 0,
      attended: attendance.some((a) => a.user_id === userId),
    }))
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at))
}

/** Groups I belong to (member or admin), with member count and next session. */
export async function fetchMyGroups(userId: string): Promise<(GroupSummary & { role: 'admin' | 'member' })[]> {
  const { data, error } = await supabase
    .from('memberships')
    .select(`role, group:groups(${GROUP_COLS}, memberships(count), sessions(${SESSION_COLS}, rsvps(count)))`)
    .eq('user_id', userId)
    .gte('group.sessions.starts_at', new Date().toISOString())
    .order('starts_at', { referencedTable: 'group.sessions' })
  if (error) throw error
  type Row = { role: 'admin' | 'member'; group: Group & { memberships: CountRow; sessions: RawSession[] } }
  return ((data ?? []) as unknown as Row[]).map(({ role, group: { memberships, sessions, ...g } }) => ({
    ...g,
    role,
    members: memberships[0]?.count ?? 0,
    sessions: withCounts(sessions),
  }))
}

export async function updateProfile(userId: string, fields: { name?: string; pace_sec_km?: number; photo_url?: string }) {
  const { error } = await supabase.from('profiles').update(fields).eq('id', userId)
  if (error) throw error
}

/** Upload a profile photo to the "avatars" bucket (folder = my user id) and return its public URL. */
export async function uploadAvatar(userId: string, file: Blob): Promise<string> {
  const path = `${userId}/avatar.jpg`
  const { error } = await supabase.storage.from('avatars').upload(path, file, { upsert: true, contentType: 'image/jpeg' })
  if (error) throw error
  const { data } = supabase.storage.from('avatars').getPublicUrl(path)
  return `${data.publicUrl}?v=${Date.now()}` // cache-buster so the new photo shows at once
}
