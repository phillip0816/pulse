import { useAuth } from '../auth/AuthProvider'
import { cityByKey } from '../lib/cities'
import { formatPace } from '../lib/format'
import { t } from '../i18n/es'

// Milestone 1: basic profile + sign out. History arrives in milestone 4.
export function Profile() {
  const { profile, signOut } = useAuth()
  if (!profile) return null
  return (
    <main className="screen fade-in">
      <h1 className="display display-l">{profile.name}</h1>
      <p className="muted" style={{ margin: 0, fontSize: 18 }}>
        {cityByKey(profile.city)?.name} · {t.activities[profile.activity]} · {formatPace(profile.pace_sec_km)}
      </p>
      <div className="spacer" />
      <button className="btn btn-block" onClick={signOut}>{t.auth.signOut}</button>
    </main>
  )
}
