import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { useAuth } from '../auth/AuthProvider'
import { Avatar } from '../components/Avatar'
import { BackBar } from '../components/BackBar'
import { formatPace, formatPrice, formatSessionTime } from '../lib/format'
import { cancelRsvp, confirmAttendance, fetchMyRole, fetchSession, rsvp, type SessionDetail } from '../lib/queries'
import { sessionAction } from '../lib/rules'
import { useNow } from '../lib/useNow'
import { t } from '../i18n/es'

export function SessionPage() {
  const { id = '' } = useParams()
  const { profile } = useAuth()
  const me = profile!.id
  const now = useNow()

  const [s, setS] = useState<SessionDetail | null | undefined>(undefined)
  const [isMember, setIsMember] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoadError(false)
    try {
      const session = await fetchSession(id)
      setS(session)
      if (session) setIsMember((await fetchMyRole(session.group.id, me)) !== null)
    } catch {
      setLoadError(true)
    }
  }, [id, me])
  useEffect(() => { load() }, [load])

  // Run a write, then reload; on failure show `message`.
  async function act(fn: () => Promise<void>, message: string) {
    setBusy(true)
    setError(null)
    try {
      await fn()
      await load()
    } catch {
      setError(message)
      await load()
    } finally {
      setBusy(false)
    }
  }

  if (loadError) {
    return (
      <main className="screen no-tabs"><BackBar />
        <div className="empty"><p style={{ margin: 0 }}>{t.group.loadError}</p><button className="btn" onClick={load}>{t.app.retry}</button></div>
      </main>
    )
  }
  if (s === undefined) return <main className="screen no-tabs"><BackBar /><p className="muted">{t.app.loading}</p></main>
  if (s === null) return <main className="screen no-tabs"><BackBar /><div className="empty">{t.session.notFound}</div></main>

  const mine = s.attendees.find((a) => a.user_id === me)
  const isAdmin = s.group.admin_id === me
  const action = sessionAction({
    isMember, hasRsvp: !!mine, attended: !!mine?.confirmed,
    going: s.going, capacity: s.capacity, startsAt: new Date(s.starts_at), now,
  })
  const { time, day } = formatSessionTime(s.starts_at, s.group.timezone)
  const spots = s.capacity === null ? t.session.noLimit : s.going >= s.capacity ? t.session.full : t.session.spotsLeft(s.capacity - s.going)
  // Who's coming: visible to members and the admin.
  const showList = isMember || isAdmin

  return (
    <main className="screen no-tabs has-action fade-in">
      <BackBar fallback={`/grupo/${s.group.id}`} />

      <header className="session-head">
        <div className="bib-num" style={{ fontSize: 76 }}>{time}<small style={{ fontSize: 16 }}>{day}</small></div>
        <Link to={`/grupo/${s.group.id}`} className="session-group">{s.group.name}</Link>
      </header>

      <dl className="rows">
        <div><dt>{t.session.meetingPoint}</dt><dd>{s.meeting_point}</dd></div>
        <div><dt>{t.admin.distance}</dt><dd>{s.distance_km ? `${Number(s.distance_km)} ${t.units.km}` : '—'}</dd></div>
        <div><dt>{t.admin.pace}</dt><dd>{formatPace(s.pace_sec_km)}</dd></div>
        <div><dt>{t.group.priceLabel}</dt><dd>{formatPrice(s.price_cents, s.group.currency)}</dd></div>
        <div><dt>{t.admin.capacity}</dt><dd>{t.session.going(s.going)} · {spots}</dd></div>
        {s.what_to_bring && <div><dt>{t.session.bring}</dt><dd>{s.what_to_bring}</dd></div>}
      </dl>

      {showList && (
        <section className="list" style={{ gap: 8 }}>
          <h2 className="section-title">{t.session.whoGoes} · {s.going}</h2>
          {s.attendees.length === 0 && <p className="muted" style={{ margin: 0 }}>{t.session.nobodyYet}</p>}
          <ul className="people">
            {s.attendees.map((a) => (
              <li key={a.user_id}>
                <Avatar name={a.name} url={a.photo_url} />
                <span className="people-name">{a.name || '—'}{a.user_id === me && ' (tú)'}</span>
                {/* Only the admin (and you, for yourself) can see who confirmed. */}
                {a.confirmed && <span className="tag tag-ok">{t.session.confirmed}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="spacer" />
      <div className="action-bar">
        {error && <div className="error" role="alert">{error}</div>}
        {action === 'join' && <Link className="btn btn-primary btn-block" to={`/grupo/${s.group.id}`}>{t.session.joinToGo}</Link>}
        {action === 'voy' && (
          <button className="btn btn-primary btn-block" disabled={busy} onClick={() => act(() => rsvp(s.id, me), t.session.rsvpError)}>
            {t.session.voy}
          </button>
        )}
        {action === 'full' && <button className="btn btn-block" disabled>{t.session.fullButton}</button>}
        {action === 'going' && (
          <>
            <span className="status-line">{t.session.youGo}</span>
            <span className="notice">{t.session.opensAt(time)}</span>
            <button className="link-btn" style={{ alignSelf: 'center' }} disabled={busy}
              onClick={() => act(() => cancelRsvp(s.id, me), t.session.cancelError)}>
              {t.session.cancel}
            </button>
          </>
        )}
        {action === 'confirm' && (
          <>
            <span className="notice">{t.session.windowOpen}</span>
            <button className="btn btn-primary btn-block" disabled={busy} onClick={() => act(() => confirmAttendance(s.id, me), t.session.attendError)}>
              {t.session.confirm}
            </button>
          </>
        )}
        {action === 'confirmed' && <span className="status-line" style={{ justifyContent: 'center', minHeight: 48 }}>{t.session.confirmed}</span>}
        {action === 'missed' && <><strong>{t.session.closed}</strong><span className="notice">{t.session.missed}</span></>}
        {action === 'startedNoRsvp' && <span className="notice" style={{ textAlign: 'center', padding: '12px 0' }}>{t.session.startedNoRsvp}</span>}
      </div>
    </main>
  )
}
