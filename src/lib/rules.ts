// The two business rules, as plain functions the UI uses to show the right
// button and message. The DATABASE enforces the same rules (see the migration);
// these only keep the screen honest. Unit-tested in rules.test.ts.

export const ATTENDANCE_WINDOW_HOURS = 3

/** Join gate: can a user with `attended` sessions join a group requiring `required`? */
export function joinGate(attended: number, required: number) {
  const missing = Math.max(0, required - attended)
  return { allowed: missing === 0, missing, progress: required === 0 ? 1 : Math.min(1, attended / required) }
}

/** Where `now` falls relative to a session's attendance window. */
export function attendanceWindow(startsAt: Date, now: Date): 'before' | 'open' | 'closed' {
  const start = startsAt.getTime()
  const end = start + ATTENDANCE_WINDOW_HOURS * 60 * 60 * 1000
  const n = now.getTime()
  if (n < start) return 'before'
  if (n <= end) return 'open'
  return 'closed'
}

export type SessionAction =
  | 'join'          // not a member: join the group first
  | 'voy'           // can tap "Voy"
  | 'full'          // no spots left
  | 'going'         // tapped "Voy", session not started (can cancel)
  | 'confirm'       // tapped "Voy", window open, not yet confirmed
  | 'confirmed'     // attendance confirmed
  | 'missed'        // tapped "Voy" but the window closed without confirming
  | 'startedNoRsvp' // started, and I hadn't tapped "Voy"

/** Which single action a person sees on a session. Mirrors the database rules. */
export function sessionAction(p: {
  isMember: boolean
  hasRsvp: boolean
  attended: boolean
  going: number
  capacity: number | null
  startsAt: Date
  now: Date
}): SessionAction {
  if (p.attended) return 'confirmed'
  const w = attendanceWindow(p.startsAt, p.now)
  if (p.hasRsvp) return w === 'before' ? 'going' : w === 'open' ? 'confirm' : 'missed'
  if (w !== 'before') return 'startedNoRsvp'
  if (!p.isMember) return 'join'
  if (p.capacity !== null && p.going >= p.capacity) return 'full'
  return 'voy'
}
