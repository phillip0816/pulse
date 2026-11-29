import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useAuth } from '../auth/AuthProvider'
import { BackBar } from '../components/BackBar'
import { GroupForm } from '../components/GroupForm'
import { fetchGroup, fetchGroupContact, updateGroup, type GroupInput } from '../lib/queries'
import { t } from '../i18n/es'

export function EditGroup() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { profile } = useAuth()
  const [initial, setInitial] = useState<GroupInput | null>(null)
  const [denied, setDenied] = useState(false)

  useEffect(() => {
    Promise.all([fetchGroup(id), fetchGroupContact(id)]).then(([g, phone]) => {
      if (!g || g.admin_id !== profile!.id) return setDenied(true)
      setInitial({
        name: g.name, activity: g.activity, city: g.city, area: g.area, timezone: g.timezone,
        lat: g.lat, lng: g.lng, description: g.description, price_cents: g.price_cents,
        currency: g.currency, min_attended: g.min_attended, fixed_info: g.fixed_info,
        contact_phone: phone ?? '',
      })
    }, () => setDenied(true))
  }, [id, profile])

  async function submit(input: GroupInput) {
    await updateGroup(id, input)
    navigate(`/grupo/${id}`, { replace: true })
  }

  return (
    <main className="screen no-tabs">
      <BackBar fallback={`/grupo/${id}`} />
      <h1 className="display display-l">{t.admin.editGroupTitle}</h1>
      {denied && <div className="empty">{t.admin.notAdmin}</div>}
      {!denied && !initial && <p className="muted">{t.app.loading}</p>}
      {initial && <GroupForm initial={initial} submitLabel={t.admin.saveGroup} onSubmit={submit} />}
    </main>
  )
}
