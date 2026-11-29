import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { formatPace, formatPrice, formatSessionTime } from '../lib/format'
import type { SessionWithCount } from '../lib/types'
import { t } from '../i18n/es'

type Props = {
  session: SessionWithCount
  timezone: string
  currency: string
  title: string          // big line: group name (Discover) or meeting point (group page)
  subtitle?: string
  extra?: ReactNode      // small line under the stats (e.g. members, gate)
  action?: ReactNode     // right side of the footer (e.g. the "Voy" button)
  to?: string            // if set, the whole card opens this page
}

// The race-bib card: start time is the bib number. Readable in two seconds:
// WHEN (number), WHERE (title/subtitle), PACE (stats), HOW MANY (footer).
export function SessionBib({ session: s, timezone, currency, title, subtitle, extra, action, to }: Props) {
  const { time, day } = formatSessionTime(s.starts_at, timezone)
  const spots =
    s.capacity === null ? t.session.noLimit : s.going >= s.capacity ? t.session.full : t.session.spotsLeft(s.capacity - s.going)
  return (
    <div className="bib">
      <div className="bib-num">
        {time}
        <small>{day}</small>
      </div>
      <div className="bib-body">
        <div className="bib-title">{to ? <Link to={to} className="bib-link">{title}</Link> : title}</div>
        {subtitle && <div className="bib-sub">{subtitle}</div>}
        <div className="bib-stats">
          {s.distance_km !== null && <span>{Number(s.distance_km)} {t.units.km}</span>}
          <span>{formatPace(s.pace_sec_km)}</span>
          <span>{formatPrice(s.price_cents, currency)}</span>
        </div>
        {extra}
      </div>
      <div className="bib-foot">
        <span><b>{t.session.going(s.going)}</b> · {spots}</span>
        {action}
      </div>
    </div>
  )
}
