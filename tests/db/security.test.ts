// Checks the DATABASE rules against the real Supabase project, signing in as
// throwaway users exactly like the app does. Run with: npm run test:db
// Creates users named test+…@pulse.test and deletes them at the end.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

process.loadEnvFile('.env')
const URL = process.env.VITE_SUPABASE_URL!
const KEY = process.env.VITE_SUPABASE_PUBLISHABLE_KEY!
const run = Date.now().toString(36)

const newClient = () => createClient(URL, KEY, { auth: { persistSession: false, autoRefreshToken: false } })

async function newUser(label: string) {
  const client = newClient()
  const { data, error } = await client.auth.signUp({ email: `test+${run}-${label}@pulse.test`, password: 'test-password-123' })
  if (error || !data.user) throw error ?? new Error('no user')
  return { client, id: data.user.id }
}

// Runs SQL as the project owner (cleanup and test setup only).
async function adminSql(query: string) {
  const res = await fetch(`https://api.supabase.com/v1/projects/${process.env.SUPABASE_PROJECT_REF}/database/query`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.SUPABASE_ACCESS_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
  })
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const inSeconds = (s: number) => new Date(Date.now() + s * 1000).toISOString()

let admin: { client: SupabaseClient; id: string }
let runner: { client: SupabaseClient; id: string }
let groupId: string
let gatedGroupId: string

beforeAll(async () => {
  admin = await newUser('admin')
  runner = await newUser('runner')

  const g = await admin.client
    .from('groups')
    .insert({ name: 'Grupo de prueba', city: 'madrid', timezone: 'Europe/Madrid', admin_id: admin.id, contact_phone: '+34000000000' })
    .select('id')
    .single()
  if (g.error) throw g.error
  groupId = g.data.id

  const gated = await admin.client
    .from('groups')
    .insert({ name: 'Grupo exigente', city: 'madrid', timezone: 'Europe/Madrid', admin_id: admin.id, min_attended: 1 })
    .select('id')
    .single()
  if (gated.error) throw gated.error
  gatedGroupId = gated.data.id
})

afterAll(async () => {
  await adminSql(`delete from auth.users where email like 'test+${run}-%@pulse.test'`)
})

describe('groups', () => {
  it('signed-out visitors cannot read groups', async () => {
    const { data, error } = await newClient().from('groups').select('id').limit(1)
    expect(error ?? data?.length === 0).toBeTruthy()
  })

  it('creating a group makes the creator its admin member', async () => {
    const { data } = await admin.client.from('memberships').select('role').eq('group_id', groupId).eq('user_id', admin.id).single()
    expect(data?.role).toBe('admin')
  })

  it("a non-admin cannot edit someone else's group", async () => {
    const { data } = await runner.client.from('groups').update({ name: 'Hackeado' }).eq('id', groupId).select('id')
    expect(data).toEqual([])
  })

  it('the contact phone column cannot be read directly', async () => {
    const { error } = await runner.client.from('groups').select('contact_phone').eq('id', groupId)
    expect(error).not.toBeNull()
  })

  it('the phone is hidden from non-members', async () => {
    const { data } = await runner.client.rpc('group_contact', { gid: groupId })
    expect(data).toBeNull()
  })
})

describe('profiles', () => {
  it("a user cannot edit someone else's profile", async () => {
    const { data } = await runner.client.from('profiles').update({ name: 'Otro' }).eq('id', admin.id).select('id')
    expect(data).toEqual([])
  })
  it('a user can edit their own profile', async () => {
    const { data } = await runner.client.from('profiles').update({ name: 'Runner', city: 'madrid' }).eq('id', runner.id).select('name')
    expect(data?.[0]?.name).toBe('Runner')
  })
})

describe('join gate', () => {
  it('a user cannot join pretending to be someone else', async () => {
    const { error } = await runner.client.from('memberships').insert({ user_id: admin.id, group_id: groupId })
    expect(error).not.toBeNull()
  })
  it('a user cannot make themselves admin', async () => {
    const { error } = await runner.client.from('memberships').insert({ user_id: runner.id, group_id: groupId, role: 'admin' })
    expect(error).not.toBeNull()
  })
  it('joining an open group works, and then the phone is visible', async () => {
    const { error } = await runner.client.from('memberships').insert({ user_id: runner.id, group_id: groupId })
    expect(error).toBeNull()
    const { data } = await runner.client.rpc('group_contact', { gid: groupId })
    expect(data).toBe('+34000000000')
  })
  it('joining a gated group fails with 0 attended sessions', async () => {
    const { error } = await runner.client.from('memberships').insert({ user_id: runner.id, group_id: gatedGroupId })
    expect(error).not.toBeNull()
  })
})

describe('sessions, RSVP and attendance window', () => {
  let futureId: string
  let soonId: string

  it('only the admin can create sessions', async () => {
    const bad = await runner.client.from('sessions').insert({ group_id: groupId, starts_at: inSeconds(3600), meeting_point: 'X' })
    expect(bad.error).not.toBeNull()

    const ok = await admin.client
      .from('sessions')
      .insert([
        { group_id: groupId, starts_at: inSeconds(86400), meeting_point: 'Puerta de Alcalá', capacity: 1 },
        { group_id: groupId, starts_at: inSeconds(8), meeting_point: 'Puerta de Alcalá' },
      ])
      .select('id, starts_at')
      .order('starts_at')
    expect(ok.error).toBeNull()
    soonId = ok.data![0].id
    futureId = ok.data![1].id
  })

  it('a member can tap "Voy"; capacity is enforced', async () => {
    expect((await runner.client.from('rsvps').insert({ user_id: runner.id, session_id: futureId })).error).toBeNull()
    // capacity 1 is now full, so the admin's own RSVP is refused
    expect((await admin.client.from('rsvps').insert({ user_id: admin.id, session_id: futureId })).error).not.toBeNull()
  })

  it('attendance is refused before the session starts', async () => {
    const { error } = await runner.client.from('attendance').insert({ user_id: runner.id, session_id: futureId })
    expect(error).not.toBeNull()
  })

  it('attendance is refused without an RSVP, accepted with one once started', async () => {
    expect((await runner.client.from('rsvps').insert({ user_id: runner.id, session_id: soonId })).error).toBeNull()
    await sleep(10_000) // wait for the session to start

    // admin never tapped "Voy" on this session
    expect((await admin.client.from('attendance').insert({ user_id: admin.id, session_id: soonId })).error).not.toBeNull()
    // RSVP after start is refused
    expect((await admin.client.from('rsvps').insert({ user_id: admin.id, session_id: soonId })).error).not.toBeNull()
    // the runner did, and is inside the window
    expect((await runner.client.from('attendance').insert({ user_id: runner.id, session_id: soonId })).error).toBeNull()
  }, 20_000)

  it('attendance outside the 3-hour window is refused', async () => {
    // Move the session 4 hours into the past (owner SQL), then try to confirm again on a fresh row.
    await adminSql(`delete from public.attendance where session_id = '${soonId}';
                    update public.sessions set starts_at = now() - interval '4 hours' where id = '${soonId}'`)
    const { error } = await runner.client.from('attendance').insert({ user_id: runner.id, session_id: soonId })
    expect(error).not.toBeNull()
  })

  it('with 1 attended session, the gated group now accepts the runner', async () => {
    await adminSql(`update public.sessions set starts_at = now() - interval '1 hour' where id = '${soonId}'`)
    expect((await runner.client.from('attendance').insert({ user_id: runner.id, session_id: soonId })).error).toBeNull()
    const { error } = await runner.client.from('memberships').insert({ user_id: runner.id, group_id: gatedGroupId })
    expect(error).toBeNull()
  })
})
