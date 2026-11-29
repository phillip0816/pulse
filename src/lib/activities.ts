// Activities are data, not code paths. v1 only opens running; the rest are
// listed so the UI and database never assume "always running".
export const ACTIVITIES = [
  { key: 'running', enabled: true },
  { key: 'hiking', enabled: false },
  { key: 'cycling', enabled: false },
  { key: 'kayak', enabled: false },
  { key: 'football', enabled: false },
] as const

export type ActivityKey = (typeof ACTIVITIES)[number]['key']
