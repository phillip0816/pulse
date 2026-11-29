import { describe, expect, it } from 'vitest'
import { attendanceWindow, joinGate, sessionAction } from './rules'

describe('joinGate', () => {
  it('lets anyone into an open group', () => {
    expect(joinGate(0, 0)).toEqual({ allowed: true, missing: 0, progress: 1 })
  })
  it('blocks when attended sessions are below the minimum', () => {
    expect(joinGate(1, 3)).toMatchObject({ allowed: false, missing: 2 })
    expect(joinGate(1, 3).progress).toBeCloseTo(1 / 3)
  })
  it('allows exactly at the minimum and above it', () => {
    expect(joinGate(3, 3).allowed).toBe(true)
    expect(joinGate(10, 3)).toMatchObject({ allowed: true, missing: 0, progress: 1 })
  })
})

describe('attendanceWindow', () => {
  const start = new Date('2026-12-02T07:00:00Z')
  const at = (iso: string) => attendanceWindow(start, new Date(iso))

  it('is closed before the start', () => {
    expect(at('2026-12-02T06:59:59Z')).toBe('before')
  })
  it('opens exactly at the start', () => {
    expect(at('2026-12-02T07:00:00Z')).toBe('open')
  })
  it('stays open until three hours after, inclusive', () => {
    expect(at('2026-12-02T09:30:00Z')).toBe('open')
    expect(at('2026-12-02T10:00:00Z')).toBe('open')
  })
  it('closes after three hours', () => {
    expect(at('2026-12-02T10:00:01Z')).toBe('closed')
  })
})

describe('sessionAction', () => {
  const startsAt = new Date('2026-12-02T07:00:00Z')
  const before = new Date('2026-12-02T06:00:00Z')
  const during = new Date('2026-12-02T08:00:00Z')
  const after = new Date('2026-12-02T10:30:00Z')
  const base = { isMember: true, hasRsvp: false, attended: false, going: 3, capacity: 10, startsAt, now: before }

  it('asks non-members to join first', () => {
    expect(sessionAction({ ...base, isMember: false })).toBe('join')
  })
  it('offers "Voy" to members before the start', () => {
    expect(sessionAction(base)).toBe('voy')
  })
  it('shows full when capacity is reached, unless I already have a spot', () => {
    expect(sessionAction({ ...base, going: 10 })).toBe('full')
    expect(sessionAction({ ...base, going: 10, hasRsvp: true })).toBe('going')
    expect(sessionAction({ ...base, going: 99, capacity: null })).toBe('voy')
  })
  it('asks for confirmation only inside the window, and only with "Voy"', () => {
    expect(sessionAction({ ...base, hasRsvp: true, now: during })).toBe('confirm')
    expect(sessionAction({ ...base, hasRsvp: false, now: during })).toBe('startedNoRsvp')
  })
  it('marks missed after the window, confirmed once attended', () => {
    expect(sessionAction({ ...base, hasRsvp: true, now: after })).toBe('missed')
    expect(sessionAction({ ...base, hasRsvp: true, attended: true, now: after })).toBe('confirmed')
  })
})
