import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { useAuth } from '../auth/AuthProvider'
import { BackBar } from '../components/BackBar'
import { SessionBib } from '../components/SessionBib'
import { cityByKey } from '../lib/cities'
import { formatPrice } from '../lib/format'
import {
  cancelRsvp, deleteSession, fetchAttendedCount, fetchGroup, fetchGroupContact, fetchMyRole, fetchMyRsvps, joinGroup,
  leaveGroup, rsvp, type GroupDetail,
} from '../lib/queries'
import { joinGate, sessionAction } from '../lib/rules'
import { useNow } from '../lib/useNow'
import { t } from '../i18n/es'

type Role = 'admin' | 'member' | null

/** wa.me wants digits only, with country code: "+34 600 00 00 00" → "34600000000" */
function whatsappLink(phone: string, text: string) {
  return `https://wa.me/${phone.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`
}

export function GroupPage() {
  const { id = '' } = useParams()
  const { profile } = useAuth()
  const me = profile!.id
  const now = useNow()

  const [group, setGroup] = useState<GroupDetail | null | undefined>(undefined) // undefined = loading
  const [role, setRole] = useState<Role>(null)
  const [attended, setAttended] = useState(0)
  const [phone, setPhone] = useState<string | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [myRsvps, setMyRsvps] = useState<Set<string>>(new Set())

  // One-tap "Voy" right on the card (tap again to cancel).
  async function toggleRsvp(sessionId: string) {
    setActionError(null)
    try {
      if (myRsvps.has(sessionId)) await cancelRsvp(sessionId, me)
      else await rsvp(sessionId, me)
    } catch {
      setActionError(myRsvps.has(sessionId) ? t.session.cancelError : t.session.rsvpError)
    }
    await load()
  }

  const load = useCallback(async () => {
    setLoadError(false)
    try {
      const [g, r, a] = await Promise.all([fetchGroup(id), fetchMyRole(id, me), fetchAttendedCount(me)])
      setGroup(g)
      setRole(r)
      setAttended(a)
      // The database only returns the phone to members.
      setPhone(r ? await fetchGroupContact(id) : null)
      setMyRsvps(r && g ? await fetchMyRsvps(me, g.sessions.map((s) => s.id)) : new Set())
    } catch {
      setLoadError(true)
    }
  }, [id, me])
  useEffect(() => { load() }, [load])

  async function join() {
    setBusy(true)
    setActionError(null)
    try {
      await joinGroup(id, me)
      await load()
    } catch {
      setActionError(gate.allowed ? t.group.joinError : t.group.joinGateError)
    } finally {
      setBusy(false)
    }
  }

  async function leave() {
    setBusy(true)
    setActionError(null)
    try {
      await leaveGroup(id, me)
      await load()
    } catch {
      setActionError(t.group.leaveError)
    } finally {
      setBusy(false)
    }
  }

  // Admin: delete a session with two taps (first tap arms, second deletes).
  const [armedDelete, setArmedDelete] = useState<string | null>(null)
  async function removeSession(sessionId: string) {
    if (armedDelete !== sessionId) return setArmedDelete(sessionId)
    setArmedDelete(null)
    try {
      await deleteSession(sessionId)
      await load()
    } catch {
      setActionError(t.admin.deleteError)
    }
  }

  const topbar = <BackBar />

  if (loadError) {
    return (
      <main className="screen no-tabs">
        {topbar}
        <div className="empty">
          <p style={{ margin: 0 }}>{t.group.loadError}</p>
          <button className="btn" onClick={load}>{t.app.retry}</button>
        </div>
      </main>
    )
  }
  if (group === undefined) return <main className="screen no-tabs">{topbar}<p className="muted">{t.app.loading}</p></main>
  if (group === null) return <main className="screen no-tabs">{topbar}<div className="empty">{t.group.notFound}</div></main>

  const gate = joinGate(attended, group.min_attended)
  const city = cityByKey(group.city)?.name ?? group.city

  return (
    <main className="screen no-tabs has-action fade-in">
      {topbar}
      <div>
        <h1 className="display display-l">{group.name}</h1>
        <p className="muted" style={{ margin: '8px 0 0', fontSize: 17 }}>
          {t.activities[group.activity] ?? group.activity} · {group.area}, {city}
        </p>
      </div>

      <dl className="facts" style={{ margin: 0 }}>
        <div><dt>{t.group.organizedBy}</dt><dd>{group.admin?.name || '—'}</dd></div>
        <div><dt>{t.group.membersLabel}</dt><dd>{group.members}</dd></div>
        <div><dt>{t.group.priceLabel}</dt><dd>{formatPrice(group.price_cents, group.currency)}</dd></div>
        <div><dt>{t.group.sessionsLabel}</dt><dd>{group.sessions.length}</dd></div>
      </dl>

      {group.min_attended > 0 && !role && (
        <div className={'gate' + (gate.allowed ? ' ok' : '')}>
          <strong>{t.group.gateTitle(group.min_attended)}</strong>
          <div className="gate-bar" role="progressbar" aria-valuemin={0} aria-valuemax={group.min_attended} aria-valuenow={Math.min(attended, group.min_attended)}>
            <span style={{ width: `${gate.progress * 100}%` }} />
          </div>
          <span className="muted">
            {t.group.gateProgress(attended, group.min_attended)} · {gate.allowed ? t.group.gateOk : t.group.gateMissing(gate.missing)}
          </span>
        </div>
      )}

      {group.description && (
        <section>
          <h2 className="section-title">{t.group.about}</h2>
          <p className="prose" style={{ marginTop: 8 }}>{group.description}</p>
        </section>
      )}

      {group.fixed_info && (
        <section>
          <h2 className="section-title">{t.group.info}</h2>
          <div className="pinned" style={{ marginTop: 8 }}>{group.fixed_info}</div>
        </section>
      )}

      <section className="list">
        <h2 className="section-title">{t.group.upcoming}</h2>
        {group.sessions.length === 0 && <p className="muted" style={{ margin: 0 }}>{t.group.noSessions}</p>}
        {group.sessions.map((s) => {
          // Same rule as the session page decides the card's button.
          const action = sessionAction({
            isMember: !!role, hasRsvp: myRsvps.has(s.id), attended: false,
            going: s.going, capacity: s.capacity, startsAt: new Date(s.starts_at), now,
          })
          return (
            <SessionBib key={s.id} session={s} timezone={group.timezone} currency={group.currency} title={s.meeting_point}
              subtitle={s.what_to_bring || undefined}
              to={`/sesion/${s.id}`}
              action={
                role === 'admin' ? (
                  <button className="del-btn" onClick={() => removeSession(s.id)}>
                    {armedDelete === s.id ? t.admin.confirmDelete : t.admin.deleteSession}
                  </button>
                ) : action === 'going' ? (
                  <button className="btn btn-sm btn-going" aria-pressed="true" onClick={() => toggleRsvp(s.id)}>{t.session.youGo} ✓</button>
                ) : action === 'voy' ? (
                  <button className="btn btn-sm btn-primary" onClick={() => toggleRsvp(s.id)}>{t.session.voy}</button>
                ) : action === 'confirm' ? (
                  <Link className="btn btn-sm btn-primary" to={`/sesion/${s.id}`}>{t.myGroups.confirmNow}</Link>
                ) : null
              } />
          )
        })}
      </section>

      <div className="spacer" />
      {/* One primary action, pinned to the bottom: Unirme, or WhatsApp once you're in. */}
      <div className="action-bar">
        {actionError && <div className="error" role="alert">{actionError}</div>}
        {!role && (
          <button className="btn btn-primary btn-block" disabled={busy || !gate.allowed} onClick={join}>
            {busy ? t.group.joining : gate.allowed ? t.group.join : t.group.gateMissing(gate.missing)}
          </button>
        )}
        {role === 'admin' && (
          <>
            <span className="status-line">{t.group.youAreAdmin}</span>
            <div className="admin-tools">
              <Link className="btn" to={`/grupo/${group.id}/editar`}>{t.admin.editGroup}</Link>
              <Link className="btn btn-primary" to={`/grupo/${group.id}/nueva-sesion`}>{t.admin.addSession}</Link>
            </div>
          </>
        )}
        {role === 'member' && (
          <>
            <span className="status-line">{t.group.youAreMember}</span>
            {phone ? (
              <a className="btn btn-primary btn-block" href={whatsappLink(phone, t.group.whatsappText(group.name))} target="_blank" rel="noreferrer">
                {t.group.whatsapp}
              </a>
            ) : (
              <span className="notice">{t.group.noPhone}</span>
            )}
            <button className="link-btn" style={{ alignSelf: 'center' }} disabled={busy} onClick={leave}>{t.group.leave}</button>
          </>
        )}
        {!role && gate.allowed && <span className="notice" style={{ textAlign: 'center' }}>{t.group.joinToContact}</span>}
      </div>
    </main>
  )
}
