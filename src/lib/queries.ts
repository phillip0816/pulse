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
    .gte('sessions.starts_at', new Date().toISOString())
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
