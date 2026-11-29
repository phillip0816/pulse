import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../auth/AuthProvider'
import { SessionBib } from '../components/SessionBib'
import { fetchMyGroups, fetchMyNextSessions, type GroupSummary, type MyNextSession } from '../lib/queries'
import { attendanceWindow } from '../lib/rules'
import { useNow } from '../lib/useNow'
import { t } from '../i18n/es'

// My next sessions on top (including ones happening now, so I can confirm),
// then every group I joined or organize.
export function MyGroups() {
  const { profile } = useAuth()
  const me = profile!.id
  const now = useNow()
  const [next, setNext] = useState<MyNextSession[] | null>(null)
  const [groups, setGroups] = useState<(GroupSummary & { role: 'admin' | 'member' })[] | null>(null)
  const [error, setError] = useState(false)

  const load = useCallback(() => {
    setError(false)
    Promise.all([fetchMyNextSessions(me), fetchMyGroups(me)]).then(([n, g]) => {
      setNext(n)
      setGroups(g)
    }, () => setError(true))
  }, [me])
  useEffect(load, [load])

  if (error) {
    return (
      <main className="screen">
        <h1 className="display display-l">{t.tabs.myGroups}</h1>
        <div className="empty"><p style={{ margin: 0 }}>{t.discover.loadError}</p><button className="btn" onClick={load}>{t.app.retry}</button></div>
      </main>
    )
  }

  return (
    <main className="screen">
      <h1 className="display display-l">{t.tabs.myGroups}</h1>
      {(next === null || groups === null) && <p className="muted">{t.app.loading}</p>}

      {next && (
        <section className="list">
          <h2 className="section-title">{t.myGroups.nextTitle}</h2>
          {next.length === 0 && <p className="muted" style={{ margin: 0 }}>{t.myGroups.emptyNext}</p>}
          {next.map((s) => {
            const open = attendanceWindow(new Date(s.starts_at), now) === 'open'
            return (
              <SessionBib key={s.id} session={s} timezone={s.group.timezone} currency={s.group.currency}
                title={s.group.name} subtitle={s.meeting_point} to={`/sesion/${s.id}`}
                action={
                  s.attended ? <span className="tag tag-ok">{t.myGroups.attendedBadge}</span>
                  : open ? <Link className="btn btn-sm btn-primary" to={`/sesion/${s.id}`}>{t.myGroups.confirmNow}</Link>
                  : <span className="tag tag-gate">{t.session.youGo}</span>
                } />
            )
          })}
        </section>
      )}

      {groups && (
        <section className="list" style={{ gap: 8 }}>
          <h2 className="section-title">{t.myGroups.groupsTitle}</h2>
          {groups.length === 0 && (
            <div className="empty">
              <p style={{ margin: 0 }}>{t.myGroups.emptyGroups}</p>
              <Link className="btn btn-primary" to="/">{t.myGroups.findGroups}</Link>
            </div>
          )}
          {groups.map((g) => (
            <Link key={g.id} to={`/grupo/${g.id}`} className="choice" style={{ textDecoration: 'none', color: 'inherit' }}>
              <span>
                {g.name}
                <small style={{ display: 'block' }}>{g.area} · {t.discover.members(g.members)}</small>
              </span>
              {g.role === 'admin' && <span className="tag tag-gate">{t.myGroups.adminBadge}</span>}
            </Link>
          ))}
        </section>
      )}
    </main>
  )
}
