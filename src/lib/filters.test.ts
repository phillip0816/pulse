import { describe, expect, it } from 'vitest'
import { groupMatches, paceBand, weekdayIn } from './filters'
import type { SessionWithCount } from './types'

const session = (starts_at: string, pace: number | null): SessionWithCount => ({
  id: starts_at, group_id: 'g', starts_at, meeting_point: '', distance_km: 5,
  pace_sec_km: pace, capacity: null, what_to_bring: '', price_cents: 0, going: 0,
})

describe('paceBand', () => {
  it('splits at 5:00 and 6:00 per km', () => {
    expect(paceBand(299)).toBe('fast')
    expect(paceBand(300)).toBe('medium')
    expect(paceBand(360)).toBe('medium')
    expect(paceBand(361)).toBe('easy')
  })
})

describe('weekdayIn', () => {
  it("uses the group's time zone, not the device's", () => {
    // Wed 2 Dec 2026, 03:00 UTC = 04:00 Wed in Madrid, but 21:00 Tue 1 Dec in Mexico City
    expect(weekdayIn('2026-12-02T03:00:00Z', 'Europe/Madrid')).toBe(2) // Wednesday
    expect(weekdayIn('2026-12-02T03:00:00Z', 'America/Mexico_City')).toBe(1) // Tuesday
  })
})

describe('groupMatches', () => {
  const g = {
    activity: 'running',
    timezone: 'Europe/Madrid',
    sessions: [session('2026-12-01T06:00:00Z', 360), session('2026-12-05T07:30:00Z', 280)], // Tue medium, Sat fast
  }
  it('matches with no filters', () => {
    expect(groupMatches(g, { activity: null, day: null, pace: null })).toBe(true)
  })
  it('filters by activity', () => {
    expect(groupMatches(g, { activity: 'hiking', day: null, pace: null })).toBe(false)
  })
  it('needs ONE session matching both day and pace', () => {
    expect(groupMatches(g, { activity: null, day: 1, pace: 'medium' })).toBe(true)
    expect(groupMatches(g, { activity: null, day: 5, pace: 'fast' })).toBe(true)
    expect(groupMatches(g, { activity: null, day: 1, pace: 'fast' })).toBe(false) // Tue is medium
  })
  it('a group with no upcoming sessions only matches without day/pace filters', () => {
    const empty = { ...g, sessions: [] }
    expect(groupMatches(empty, { activity: null, day: null, pace: null })).toBe(true)
    expect(groupMatches(empty, { activity: null, day: 2, pace: null })).toBe(false)
  })
})
