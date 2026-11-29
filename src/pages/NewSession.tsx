import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useAuth } from '../auth/AuthProvider'
import { BackBar } from '../components/BackBar'
import { parsePrice } from '../components/GroupForm'
import { ErrorState } from '../components/States'
import { cityByKey } from '../lib/cities'
import { formatPace, formatSessionTime } from '../lib/format'
import { createSessions, fetchGroup, type GroupDetail, type SessionInput } from '../lib/queries'
import { addDays, addWeeks, todayIn, zonedToUtc } from '../lib/time'
import { t } from '../i18n/es'

const REPEAT_COUNT = 4 // "repeat weekly" = this session + the next 3 weeks

export function NewSession() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { profile } = useAuth()
  const [group, setGroup] = useState<GroupDetail | null | undefined>(undefined)
  const [loadError, setLoadError] = useState(false)

  const [date, setDate] = useState('')
  const [time, setTime] = useState('07:00')
  const [meetingPoint, setMeetingPoint] = useState('')
  const [distance, setDistance] = useState('6')
  const [pace, setPace] = useState(360)
  const [capacity, setCapacity] = useState('')
  const [bring, setBring] = useState('')
  const [price, setPrice] = useState('0')
  const [repeat, setRepeat] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchGroup(id).then((g) => {
      setGroup(g)
      if (!g) return
      setDate(addDays(todayIn(g.timezone), 1)) // default: tomorrow
      setPrice(String(g.price_cents / 100))
      // Prefill from the group's latest session, so weekly admins type less.
      const last = g.sessions[g.sessions.length - 1]
      if (last) {
        setMeetingPoint(last.meeting_point)
        if (last.distance_km) setDistance(String(last.distance_km))
        if (last.pace_sec_km) setPace(last.pace_sec_km)
        if (last.capacity) setCapacity(String(last.capacity))
        setBring(last.what_to_bring)
      }
    }, () => setLoadError(true))
  }, [id])

  if (loadError) return <main className="screen no-tabs"><BackBar /><ErrorState message={t.group.loadError} /></main>
  if (group === undefined) return <main className="screen no-tabs"><BackBar /><p className="muted">{t.app.loading}</p></main>
  if (!group || group.admin_id !== profile!.id) {
    return <main className="screen no-tabs"><BackBar /><div className="empty">{t.admin.notAdmin}</div></main>
  }
  const g = group
  const cityName = cityByKey(g.city)?.name ?? g.city

  // The dates this form will create, in the group's time zone.
  const dates = Array.from({ length: repeat ? REPEAT_COUNT : 1 }, (_, i) => addWeeks(date || todayIn(g.timezone), i))
  const preview = dates.map((d) => formatSessionTime(zonedToUtc(d, time, g.timezone).toISOString(), g.timezone).day).join(', ')

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (!meetingPoint.trim()) return setError(t.admin.meetingRequired)
    const first = zonedToUtc(dates[0], time, g.timezone)
    if (first.getTime() <= Date.now()) return setError(t.admin.sessionPast)
    const cents = parsePrice(price)
    const km = Number(distance.replace(',', '.'))
    if (cents === null) return setError(t.admin.saveError)

    const rows: SessionInput[] = dates.map((d) => ({
      group_id: g.id,
      starts_at: zonedToUtc(d, time, g.timezone).toISOString(),
      meeting_point: meetingPoint.trim(),
      distance_km: km > 0 ? km : null,
      pace_sec_km: pace,
      capacity: Number(capacity) > 0 ? Math.floor(Number(capacity)) : null,
      what_to_bring: bring.trim(),
      price_cents: cents,
    }))
    setBusy(true)
    try {
      await createSessions(rows)
      navigate(`/grupo/${g.id}`, { replace: true })
    } catch {
      setError(t.admin.saveError)
      setBusy(false)
    }
  }

  return (
    <main className="screen no-tabs">
      <BackBar fallback={`/grupo/${g.id}`} />
      <div>
        <h1 className="display display-l">{t.admin.newSessionTitle}</h1>
        <p className="muted" style={{ margin: '8px 0 0' }}>{g.name}</p>
      </div>

      <form onSubmit={submit} className="form">
        <div className="row-2">
          <div className="field">
            <label htmlFor="s-date">{t.admin.date}</label>
            <input id="s-date" className="input" type="date" required min={todayIn(g.timezone)}
              value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="s-time">{t.admin.time}</label>
            <input id="s-time" className="input" type="time" required value={time} onChange={(e) => setTime(e.target.value)} />
          </div>
        </div>
        <span className="hint" style={{ marginTop: -8 }}>{t.admin.timeHint(cityName)}</span>

        <div className="field">
          <label htmlFor="s-meet">{t.admin.meetingPoint}</label>
          <input id="s-meet" className="input" required maxLength={120} placeholder={t.admin.meetingPointPlaceholder}
            value={meetingPoint} onChange={(e) => setMeetingPoint(e.target.value)} />
          <span className="hint">{t.admin.meetingPointHint}</span>
        </div>

        <div className="row-2">
          <div className="field">
            <label htmlFor="s-km">{t.admin.distance}</label>
            <input id="s-km" className="input" inputMode="decimal" value={distance} onChange={(e) => setDistance(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="s-cap">{t.admin.capacity}</label>
            <input id="s-cap" className="input" type="number" inputMode="numeric" min={1} placeholder="—"
              value={capacity} onChange={(e) => setCapacity(e.target.value)} />
          </div>
        </div>
        <span className="hint">{t.admin.capacityHint}</span>

        <div className="field">
          <label htmlFor="s-pace">{t.admin.pace}</label>
          <div className="pace-readout" style={{ fontSize: 44 }} aria-live="polite">{formatPace(pace)}</div>
          <input id="s-pace" type="range" min={210} max={540} step={15} value={pace} onChange={(e) => setPace(Number(e.target.value))} />
        </div>

        <div className="field">
          <label htmlFor="s-bring">{t.admin.whatToBring}</label>
          <input id="s-bring" className="input" maxLength={120} placeholder={t.admin.whatToBringPlaceholder}
            value={bring} onChange={(e) => setBring(e.target.value)} />
        </div>

        <div className="field">
          <label htmlFor="s-price">{t.admin.price(g.currency)}</label>
          <input id="s-price" className="input" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
        </div>

        <label className="toggle">
          <input type="checkbox" checked={repeat} onChange={(e) => setRepeat(e.target.checked)} />
          <span>
            <strong>{t.admin.repeatWeekly}</strong>
            {repeat && <span className="hint" style={{ display: 'block' }}>{t.admin.repeatWeeklyHint(preview)}</span>}
          </span>
        </label>

        {error && <div className="error" role="alert">{error}</div>}
        <button className="btn btn-primary btn-block" disabled={busy}>
          {busy ? t.admin.saving : repeat ? t.admin.publishSessions : t.admin.publishSession}
        </button>
      </form>
    </main>
  )
}
