// Discover filters, as pure functions (tested in filters.test.ts).
// A group matches when at least one of its upcoming sessions matches.
import type { SessionWithCount } from './types'

/** Monday = 0 … Sunday = 6 */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6

export type PaceBand = 'easy' | 'medium' | 'fast'

/** Pace bands in seconds per km: fast < 5:00 ≤ medium ≤ 6:00 < easy */
export function paceBand(secPerKm: number): PaceBand {
  if (secPerKm < 300) return 'fast'
  if (secPerKm <= 360) return 'medium'
  return 'easy'
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

/** Weekday of a moment, in the group's own time zone. */
export function weekdayIn(iso: string, timezone: string): Weekday {
  const short = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: timezone }).format(new Date(iso))
  return WEEKDAYS.indexOf(short) as Weekday
}

export type Filters = { activity: string | null; day: Weekday | null; pace: PaceBand | null }

export function sessionMatches(s: SessionWithCount, timezone: string, f: Filters): boolean {
  if (f.day !== null && weekdayIn(s.starts_at, timezone) !== f.day) return false
  if (f.pace !== null && (s.pace_sec_km === null || paceBand(s.pace_sec_km) !== f.pace)) return false
  return true
}

export function groupMatches(
  g: { activity: string; timezone: string; sessions: SessionWithCount[] },
  f: Filters,
): boolean {
  if (f.activity && g.activity !== f.activity) return false
  if (f.day === null && f.pace === null) return true
  return g.sessions.some((s) => sessionMatches(s, g.timezone, f))
}
