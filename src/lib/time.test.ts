import { describe, expect, it } from 'vitest'
import { addWeeks, todayIn, zonedToUtc } from './time'

describe('zonedToUtc', () => {
  it('Madrid winter (UTC+1)', () => {
    expect(zonedToUtc('2026-12-01', '07:00', 'Europe/Madrid').toISOString()).toBe('2026-12-01T06:00:00.000Z')
  })
  it('Madrid summer (UTC+2)', () => {
    expect(zonedToUtc('2026-07-01', '07:00', 'Europe/Madrid').toISOString()).toBe('2026-07-01T05:00:00.000Z')
  })
  it('Mexico City (UTC-6, no DST)', () => {
    expect(zonedToUtc('2026-12-06', '07:30', 'America/Mexico_City').toISOString()).toBe('2026-12-06T13:30:00.000Z')
  })
  it('the weekly repeat keeps 07:00 local across the DST change', () => {
    // Madrid switches to summer time on Sun 29 Mar 2026
    expect(zonedToUtc('2026-03-24', '07:00', 'Europe/Madrid').toISOString()).toBe('2026-03-24T06:00:00.000Z')
    expect(zonedToUtc(addWeeks('2026-03-24', 1), '07:00', 'Europe/Madrid').toISOString()).toBe('2026-03-31T05:00:00.000Z')
  })
})

describe('addWeeks', () => {
  it('crosses months and years', () => {
    expect(addWeeks('2026-12-29', 1)).toBe('2027-01-05')
  })
})

describe('todayIn', () => {
  it("uses the zone's date", () => {
    const late = new Date('2026-12-02T03:00:00Z') // still 1 Dec in Mexico City
    expect(todayIn('Europe/Madrid', late)).toBe('2026-12-02')
    expect(todayIn('America/Mexico_City', late)).toBe('2026-12-01')
  })
})
