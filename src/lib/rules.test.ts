import { describe, expect, it } from 'vitest'
import { attendanceWindow, joinGate } from './rules'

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
