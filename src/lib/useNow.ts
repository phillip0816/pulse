import { useEffect, useState } from 'react'

// The current time, refreshed every `ms`. Lets buttons like "Confirmar que fui"
// appear on their own when a session starts, without reloading.
export function useNow(ms = 30_000): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), ms)
    return () => clearInterval(id)
  }, [ms])
  return now
}
