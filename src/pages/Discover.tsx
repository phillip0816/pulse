import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../auth/AuthProvider'
import { CitySheet } from '../components/CitySheet'
import { SessionBib } from '../components/SessionBib'
import { ACTIVITIES } from '../lib/activities'
import { cityByKey } from '../lib/cities'
import { groupMatches, sessionMatches, type Filters, type PaceBand, type Weekday } from '../lib/filters'
import { distanceKm, getPosition, type Coords } from '../lib/geo'
import { fetchGroupsInCity, updateMyCity, type GroupSummary } from '../lib/queries'
import { t } from '../i18n/es'

const NO_FILTERS: Filters = { activity: null, day: null, pace: null }
const PACES: PaceBand[] = ['easy', 'medium', 'fast']

export function Discover() {
  const { profile, refreshProfile } = useAuth()
  const city = profile?.city ?? 'madrid'
  const [groups, setGroups] = useState<GroupSummary[] | null>(null)
  const [error, setError] = useState(false)
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const [sheet, setSheet] = useState(false)
  const [here, setHere] = useState<Coords | null>(null)
  const [locating, setLocating] = useState(false)
  const [locationDenied, setLocationDenied] = useState(false)

  const load = useCallback(() => {
    setError(false)
    setGroups(null)
    fetchGroupsInCity(city).then(setGroups, () => setError(true))
  }, [city])
  useEffect(load, [load])

  async function pickCity(key: string) {
    setSheet(false)
    if (!profile || key === city) return
    await updateMyCity(profile.id, key)
    await refreshProfile()
  }

  async function toggleNearMe() {
    if (here) return setHere(null)
    setLocating(true)
    try {
      setHere(await getPosition())
      setLocationDenied(false)
    } catch {
      setLocationDenied(true)
    } finally {
      setLocating(false)
    }
  }

  // Filter, then sort: by distance if "Cerca de mí" is on, else by next session.
  const visible = useMemo(() => {
    if (!groups) return []
    const list = groups.filter((g) => groupMatches(g, filters))
    const nextStart = (g: GroupSummary) => g.sessions[0]?.starts_at ?? '9999'
    const dist = (g: GroupSummary) => (here && g.lat !== null && g.lng !== null ? distanceKm(here, { lat: g.lat, lng: g.lng }) : Infinity)
    return list.sort((a, b) => (here ? dist(a) - dist(b) : nextStart(a).localeCompare(nextStart(b))))
  }, [groups, filters, here])

  const set = <K extends keyof Filters>(key: K, value: Filters[K]) =>
    setFilters((f) => ({ ...f, [key]: f[key] === value ? null : value }))
  const filtered = filters.activity !== null || filters.day !== null || filters.pace !== null
  const cityName = cityByKey(city)?.name ?? city

  return (
    <main className="screen">
      <div className="city-head">
        <h1 className="display display-l">{cityName}</h1>
        <button className="link-btn" onClick={() => setSheet(true)}>{t.discover.changeCity}</button>
      </div>

      <div className="scroll-row" role="group" aria-label={t.discover.filters}>
        <button className="chip" aria-pressed={!!here} onClick={toggleNearMe} disabled={locating}>
          {locating ? t.discover.locating : t.discover.nearMe}
        </button>
        <span className="sep" />
        {ACTIVITIES.filter((a) => a.enabled).map((a) => (
          <button key={a.key} className="chip" aria-pressed={filters.activity === a.key} onClick={() => set('activity', a.key)}>
            {t.activities[a.key]}
          </button>
        ))}
        <span className="sep" />
        {t.discover.days.map((label, i) => (
          <button key={label} className="chip" aria-pressed={filters.day === i} onClick={() => set('day', i as Weekday)}>
            {label}
          </button>
        ))}
        <span className="sep" />
        {PACES.map((p) => (
          <button key={p} className="chip" aria-pressed={filters.pace === p} onClick={() => set('pace', p)}>
            {t.discover.pace[p]}
          </button>
        ))}
      </div>
      {locationDenied && <p className="notice" style={{ margin: 0 }}>{t.discover.locationDenied}</p>}

      {error && (
        <div className="empty">
          <p style={{ margin: 0 }}>{t.discover.loadError}</p>
          <button className="btn" onClick={load}>{t.app.retry}</button>
        </div>
      )}
      {!error && groups === null && <p className="muted">{t.app.loading}</p>}

      {groups && visible.length === 0 && (
        <div className="empty">
          <h2 className="display display-m">{t.discover.emptyTitle}</h2>
          <p style={{ margin: 0 }}>{filtered ? t.discover.emptyBodyFiltered : t.discover.emptyBodyCity(cityName)}</p>
          {filtered && <button className="link-btn" onClick={() => setFilters(NO_FILTERS)}>{t.discover.clearFilters}</button>}
          <Link to="/crear" className="btn btn-primary">{t.discover.createGroup}</Link>
        </div>
      )}

      <div className="list">
        {visible.map((g) => {
          // Show the next session that matches the filters, so the card explains why it's here.
          const next = g.sessions.find((s) => sessionMatches(s, g.timezone, filters)) ?? g.sessions[0]
          const away = here && g.lat !== null && g.lng !== null ? distanceKm(here, { lat: g.lat, lng: g.lng }) : null
          const meta = (
            <div className="bib-meta">
              <span>{t.discover.members(g.members)}</span>
              {away !== null && <span>{t.discover.kmAway(away)}</span>}
              {g.min_attended > 0 && <span className="tag tag-gate">{t.discover.requires(g.min_attended)}</span>}
            </div>
          )
          return (
            <Link key={g.id} to={`/grupo/${g.id}`} className="card-link">
              {next ? (
                <SessionBib session={next} timezone={g.timezone} currency={g.currency}
                  title={g.name} subtitle={`${next.meeting_point} · ${g.area}`} extra={meta} />
              ) : (
                <div className="bib bib-empty">
                  <div className="bib-body">
                    <div className="bib-title">{g.name}</div>
                    <div className="bib-sub">{g.area} · {t.discover.noUpcoming}</div>
                    {meta}
                  </div>
                </div>
              )}
            </Link>
          )
        })}
      </div>

      {sheet && <CitySheet current={city} onPick={pickCity} onClose={() => setSheet(false)} />}
    </main>
  )
}
