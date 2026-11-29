// Sessions are typed in the GROUP's local time ("Tuesday 07:00 in Madrid"),
// whatever time zone the organizer's phone is in. These helpers convert
// between that wall-clock time and the UTC instant stored in the database.

/** Minutes the zone is ahead of UTC at a given instant (Madrid in winter → 60). */
function offsetMinutes(utcMs: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(new Date(utcMs))
  const n = (type: string) => Number(parts.find((p) => p.type === type)!.value)
  const asUtc = Date.UTC(n('year'), n('month') - 1, n('day'), n('hour'), n('minute'), n('second'))
  return Math.round((asUtc - utcMs) / 60000)
}

/** "2026-12-01" + "07:00" in "Europe/Madrid" → Date (2026-12-01T06:00:00Z) */
export function zonedToUtc(date: string, time: string, timeZone: string): Date {
  const [y, mo, d] = date.split('-').map(Number)
  const [h, mi] = time.split(':').map(Number)
  const wall = Date.UTC(y, mo - 1, d, h, mi)
  // Guess with the offset at the wall time, then correct once (handles DST changes).
  let utc = wall - offsetMinutes(wall, timeZone) * 60000
  utc = wall - offsetMinutes(utc, timeZone) * 60000
  return new Date(utc)
}

/** Today's date in a zone, as "YYYY-MM-DD" (for date inputs). */
export function todayIn(timeZone: string, now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}

/** Add whole days to a "YYYY-MM-DD" date. */
export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10)
}

/** Add whole weeks to a "YYYY-MM-DD" date. */
export function addWeeks(date: string, weeks: number): string {
  return addDays(date, weeks * 7)
}
