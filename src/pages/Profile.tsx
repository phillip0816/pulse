import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../auth/AuthProvider'
import { Avatar } from '../components/Avatar'
import { InstallHint } from '../components/InstallHint'
import { cityByKey } from '../lib/cities'
import { formatPace, formatSessionTime } from '../lib/format'
import { squareJpeg } from '../lib/image'
import { fetchHistory, fetchMyGroups, updateProfile, uploadAvatar, type HistoryItem } from '../lib/queries'
import { t } from '../i18n/es'

export function Profile() {
  const { profile, refreshProfile, signOut } = useAuth()
  const [history, setHistory] = useState<HistoryItem[] | null>(null)
  const [groupCount, setGroupCount] = useState<number | null>(null)
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(profile?.name ?? '')
  const [pace, setPace] = useState(profile?.pace_sec_km ?? 360)
  const [error, setError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!profile) return
    fetchHistory(profile.id).then(setHistory, () => setHistory([]))
    fetchMyGroups(profile.id).then((g) => setGroupCount(g.length), () => setGroupCount(null))
  }, [profile])

  if (!profile) return null
  const totalKm = (history ?? []).reduce((sum, h) => sum + Number(h.distance_km ?? 0), 0)

  async function onPhoto(file: File | undefined) {
    if (!file) return
    setUploading(true)
    setError(null)
    try {
      const url = await uploadAvatar(profile!.id, await squareJpeg(file))
      await updateProfile(profile!.id, { photo_url: url })
      await refreshProfile()
    } catch {
      setError(t.profile.photoError)
    } finally {
      setUploading(false)
    }
  }

  async function save() {
    setError(null)
    try {
      await updateProfile(profile!.id, { name: name.trim() || profile!.name, pace_sec_km: pace })
      await refreshProfile()
      setEditing(false)
    } catch {
      setError(t.profile.saveError)
    }
  }

  return (
    <main className="screen">
      <div className="profile-head">
        <button className="photo-btn" onClick={() => fileInput.current?.click()} disabled={uploading} aria-label={t.profile.changePhoto}>
          <Avatar name={profile.name} url={profile.photo_url} size={84} />
          <small>{uploading ? t.admin.saving : t.profile.changePhoto}</small>
        </button>
        <input ref={fileInput} type="file" accept="image/*" hidden onChange={(e) => onPhoto(e.target.files?.[0])} />
        <div style={{ minWidth: 0 }}>
          <h1 className="display display-l" style={{ overflowWrap: 'anywhere' }}>{profile.name}</h1>
          <p className="muted" style={{ margin: '6px 0 0' }}>
            {cityByKey(profile.city)?.name} · {t.activities[profile.activity]} · {formatPace(profile.pace_sec_km)}
          </p>
        </div>
      </div>

      {error && <div className="error" role="alert">{error}</div>}

      {editing ? (
        <div className="form">
          <div className="field">
            <label htmlFor="p-name">{t.profile.name}</label>
            <input id="p-name" className="input" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="p-pace">{t.profile.pace}</label>
            <div className="pace-readout" style={{ fontSize: 44 }}>{formatPace(pace)}</div>
            <input id="p-pace" type="range" min={210} max={540} step={15} value={pace} onChange={(e) => setPace(Number(e.target.value))} />
          </div>
          <div className="admin-tools">
            <button className="btn" onClick={() => setEditing(false)}>{t.profile.cancel}</button>
            <button className="btn btn-primary" onClick={save}>{t.profile.save}</button>
          </div>
        </div>
      ) : (
        <button className="link-btn" style={{ alignSelf: 'flex-start', paddingBlock: 0 }} onClick={() => setEditing(true)}>{t.profile.edit}</button>
      )}

      <InstallHint />

      <div className="stats">
        <div><b>{history?.length ?? '–'}</b><span>{t.profile.sessionsAttended}</span></div>
        <div><b>{history ? Math.round(totalKm) : '–'}</b><span>{t.profile.kmTogether}</span></div>
        <div><b>{groupCount ?? '–'}</b><span>{t.profile.groupsCount}</span></div>
      </div>

      <section>
        <h2 className="section-title">{t.profile.history}</h2>
        {history === null && <p className="muted">{t.app.loading}</p>}
        {history?.length === 0 && <p className="muted">{t.profile.emptyHistory}</p>}
        <ul className="history people" style={{ marginTop: 8 }}>
          {history?.map((h) => {
            const { day } = formatSessionTime(h.starts_at, h.timezone)
            return (
              <li key={h.session_id}>
                <span className="h-date">{day.replace(/^\S+ /, '')}</span>
                <Link to={`/grupo/${h.group_id}`} className="h-title" style={{ color: 'inherit' }}>{h.group_name}</Link>
                <span className="muted" style={{ fontSize: 14 }}>
                  {h.meeting_point}{h.distance_km ? ` · ${Number(h.distance_km)} ${t.units.km}` : ''}
                </span>
              </li>
            )
          })}
        </ul>
      </section>

      <div className="spacer" />
      <button className="btn btn-block" onClick={signOut}>{t.auth.signOut}</button>
    </main>
  )
}
