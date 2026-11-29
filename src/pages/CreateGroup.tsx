import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthProvider'
import { GroupForm } from '../components/GroupForm'
import { CITIES, cityByKey } from '../lib/cities'
import { createGroup, fetchMyAdminGroups, type GroupInput } from '../lib/queries'
import { t } from '../i18n/es'

// The "Crear" tab: shortcuts to the groups I organize, then the new-group form.
export function CreateGroup() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [mine, setMine] = useState<{ id: string; name: string; area: string }[]>([])
  useEffect(() => { fetchMyAdminGroups(profile!.id).then(setMine, () => setMine([])) }, [profile])

  const city = cityByKey(profile?.city) ?? CITIES[0]
  const initial: GroupInput = {
    name: '', activity: 'running', city: city.key, area: '', timezone: city.timezone,
    lat: city.lat, lng: city.lng, description: '', price_cents: 0, currency: city.currency,
    min_attended: 0, fixed_info: '', contact_phone: '',
  }

  async function submit(input: GroupInput) {
    const id = await createGroup(input, profile!.id)
    // Straight to the new group, ready to add its first session.
    navigate(`/grupo/${id}/nueva-sesion`, { replace: false })
  }

  return (
    <main className="screen">
      {mine.length > 0 && (
        <section className="list" style={{ gap: 8 }}>
          <h2 className="section-title">{t.admin.yourGroups}</h2>
          {mine.map((g) => (
            <Link key={g.id} to={`/grupo/${g.id}`} className="choice" style={{ textDecoration: 'none', color: 'inherit' }}>
              {g.name} <small>{g.area}</small>
            </Link>
          ))}
        </section>
      )}
      <div>
        <h1 className="display display-l">{t.admin.newGroupTitle}</h1>
        <p className="muted" style={{ margin: '8px 0 0' }}>{t.admin.newGroupHint}</p>
      </div>
      <GroupForm initial={initial} submitLabel={t.admin.createGroup} onSubmit={submit} />
    </main>
  )
}
