import { useState, type FormEvent } from 'react'
import { ACTIVITIES } from '../lib/activities'
import { CITIES, cityByKey } from '../lib/cities'
import type { GroupInput } from '../lib/queries'
import { t } from '../i18n/es'

type Props = {
  initial: GroupInput
  submitLabel: string
  onSubmit: (input: GroupInput) => Promise<void>
}

/** "5,50" or "5.50" → 550 cents. Invalid → null. */
export function parsePrice(text: string): number | null {
  const n = Number(text.trim().replace(',', '.') || '0')
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null
}

// One form for both "Crear grupo" and "Editar grupo".
export function GroupForm({ initial, submitLabel, onSubmit }: Props) {
  const [v, setV] = useState(initial)
  const [price, setPrice] = useState(initial.price_cents ? String(initial.price_cents / 100) : '0')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const set = <K extends keyof GroupInput>(k: K, value: GroupInput[K]) => setV((old) => ({ ...old, [k]: value }))

  function pickCity(key: string) {
    const c = cityByKey(key)!
    // Time zone, currency and map point come from the city.
    setV((old) => ({ ...old, city: c.key, timezone: c.timezone, currency: c.currency, lat: c.lat, lng: c.lng }))
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (v.name.trim().length < 3) return setError(t.admin.nameRequired)
    const cents = parsePrice(price)
    if (cents === null) return setError(t.admin.saveError)
    setBusy(true)
    try {
      await onSubmit({ ...v, name: v.name.trim(), area: v.area.trim(), contact_phone: v.contact_phone.trim(), price_cents: cents })
    } catch {
      setError(t.admin.saveError)
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="form">
      <div className="field">
        <label htmlFor="g-name">{t.admin.name}</label>
        <input id="g-name" className="input" required maxLength={80} placeholder={t.admin.namePlaceholder}
          value={v.name} onChange={(e) => set('name', e.target.value)} />
      </div>

      <div className="field">
        <span className="label">{t.admin.activity}</span>
        <div className="chips">
          {ACTIVITIES.map((a) => (
            <button key={a.key} type="button" className="chip" disabled={!a.enabled}
              aria-pressed={v.activity === a.key} onClick={() => set('activity', a.key)}>
              {t.activities[a.key]}{!a.enabled && ` · ${t.onboarding.soon}`}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <label htmlFor="g-city">{t.admin.city}</label>
        <select id="g-city" className="input" value={v.city} onChange={(e) => pickCity(e.target.value)}>
          {CITIES.map((c) => <option key={c.key} value={c.key}>{c.name}</option>)}
        </select>
      </div>

      <div className="field">
        <label htmlFor="g-area">{t.admin.area}</label>
        <input id="g-area" className="input" maxLength={60} placeholder={t.admin.areaPlaceholder}
          value={v.area} onChange={(e) => set('area', e.target.value)} />
      </div>

      <div className="field">
        <label htmlFor="g-desc">{t.admin.description}</label>
        <textarea id="g-desc" className="input textarea" rows={3} maxLength={600} placeholder={t.admin.descriptionPlaceholder}
          value={v.description} onChange={(e) => set('description', e.target.value)} />
      </div>

      <div className="row-2">
        <div className="field">
          <label htmlFor="g-price">{t.admin.price(v.currency)}</label>
          <input id="g-price" className="input" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="g-min">{t.admin.minAttended}</label>
          <input id="g-min" className="input" type="number" inputMode="numeric" min={0} max={100}
            value={v.min_attended} onChange={(e) => set('min_attended', Math.max(0, Number(e.target.value) || 0))} />
        </div>
      </div>
      <span className="hint">{t.admin.priceHint} {t.admin.minAttendedHint}</span>

      <div className="field">
        <label htmlFor="g-info">{t.admin.fixedInfo}</label>
        <textarea id="g-info" className="input textarea" rows={3} maxLength={600} placeholder={t.admin.fixedInfoPlaceholder}
          value={v.fixed_info} onChange={(e) => set('fixed_info', e.target.value)} />
      </div>

      <div className="field">
        <label htmlFor="g-phone">{t.admin.phone}</label>
        <input id="g-phone" className="input" type="tel" autoComplete="tel" placeholder={t.admin.phonePlaceholder}
          value={v.contact_phone} onChange={(e) => set('contact_phone', e.target.value)} />
        <span className="hint">{t.admin.phoneHint}</span>
      </div>

      {error && <div className="error" role="alert">{error}</div>}
      <button className="btn btn-primary btn-block" disabled={busy}>{busy ? t.admin.saving : submitLabel}</button>
    </form>
  )
}
