import { t } from '../i18n/es'

/** 330 → "5:30 /km" */
export function formatPace(secPerKm: number | null | undefined): string {
  if (!secPerKm) return '—'
  const m = Math.floor(secPerKm / 60)
  const s = String(secPerKm % 60).padStart(2, '0')
  return `${m}:${s} ${t.units.perKm}`
}

/** 0 → "Gratis", 500 EUR → "5 €", 5000 MXN → "$50 MXN" */
export function formatPrice(cents: number, currency: string): string {
  if (!cents) return t.units.free
  return new Intl.NumberFormat(currency === 'MXN' ? 'es-MX' : 'es-ES', {
    style: 'currency',
    currency,
    maximumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100)
}

/** Session start shown in the group's own time zone: { time: "07:00", day: "MAR 2 DIC" } */
export function formatSessionTime(startsAt: string, timezone: string) {
  const d = new Date(startsAt)
  const time = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: timezone }).format(d)
  const day = new Intl.DateTimeFormat('es-ES', { weekday: 'short', day: 'numeric', month: 'short', timeZone: timezone })
    .format(d)
    .replace(/[.,]/g, '')
    .toUpperCase()
  return { time, day }
}
