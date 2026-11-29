import { useState } from 'react'
import { useAuth } from '../auth/AuthProvider'
import { supabase } from '../lib/supabase'
import { CITIES } from '../lib/cities'
import { ACTIVITIES } from '../lib/activities'
import { formatPace } from '../lib/format'
import { t } from '../i18n/es'

// Three steps: name → city → activity and pace. Saved once, at the end.
export function Onboarding() {
  const { profile, refreshProfile } = useAuth()
  const [step, setStep] = useState(1)
  const [name, setName] = useState(profile?.name ?? '')
  const [city, setCity] = useState(profile?.city ?? '')
  const [activity, setActivity] = useState(profile?.activity ?? 'running')
  const [pace, setPace] = useState(profile?.pace_sec_km ?? 360)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const canNext = (step === 1 && name.trim().length > 0) || (step === 2 && !!city) || step === 3

  async function finish() {
    if (!profile) return
    setBusy(true)
    setError(null)
    const { error } = await supabase
      .from('profiles')
      .update({ name: name.trim(), city, activity, pace_sec_km: pace })
      .eq('id', profile.id)
    setBusy(false)
    if (error) return setError(t.onboarding.saveError)
    await refreshProfile() // App sees a complete profile and shows the tabs
  }

  return (
    <main className="screen no-tabs fade-in" key={step}>
      <div className="steps" aria-label={t.onboarding.step(step, 3)}>
        {[1, 2, 3].map((n) => <span key={n} className={n <= step ? 'done' : ''} />)}
      </div>
      <p className="hint" style={{ margin: 0 }}>{t.onboarding.step(step, 3)}</p>

      {step === 1 && (
        <>
          <h1 className="display display-l">{t.onboarding.nameTitle}</h1>
          <p className="muted" style={{ margin: 0 }}>{t.onboarding.nameHint}</p>
          <input id="name" className="input" autoFocus autoComplete="given-name" maxLength={60}
            placeholder={t.onboarding.namePlaceholder} aria-label={t.onboarding.namePlaceholder}
            value={name} onChange={(e) => setName(e.target.value)} />
        </>
      )}

      {step === 2 && (
        <>
          <h1 className="display display-l">{t.onboarding.cityTitle}</h1>
          <p className="muted" style={{ margin: 0 }}>{t.onboarding.cityHint}</p>
          <div className="choices">
            {CITIES.map((c) => (
              <button key={c.key} type="button" className="choice" aria-pressed={city === c.key} onClick={() => setCity(c.key)}>
                {c.name} <small>{c.country}</small>
              </button>
            ))}
          </div>
        </>
      )}

      {step === 3 && (
        <>
          <h1 className="display display-l">{t.onboarding.activityTitle}</h1>
          <p className="muted" style={{ margin: 0 }}>{t.onboarding.activityHint}</p>
          <div className="chips">
            {ACTIVITIES.map((a) => (
              <button key={a.key} type="button" className="chip" disabled={!a.enabled}
                aria-pressed={activity === a.key} onClick={() => setActivity(a.key)}>
                {t.activities[a.key]}{!a.enabled && ` · ${t.onboarding.soon}`}
              </button>
            ))}
          </div>
          <div className="field" style={{ marginTop: 12 }}>
            <label htmlFor="pace">{t.onboarding.paceLabel}</label>
            <div className="pace-readout" aria-live="polite">{formatPace(pace)}</div>
            <input id="pace" type="range" min={210} max={540} step={15}
              value={pace} onChange={(e) => setPace(Number(e.target.value))} />
          </div>
        </>
      )}

      {error && <div className="error" role="alert">{error}</div>}
      <div className="spacer" />
      <div style={{ display: 'flex', gap: 12 }}>
        {step > 1 && <button className="btn" onClick={() => setStep(step - 1)}>{t.onboarding.back}</button>}
        {step < 3 ? (
          <button className="btn btn-primary" style={{ flex: 1 }} disabled={!canNext} onClick={() => setStep(step + 1)}>
            {t.onboarding.next}
          </button>
        ) : (
          <button className="btn btn-primary" style={{ flex: 1 }} disabled={busy} onClick={finish}>
            {t.onboarding.finish}
          </button>
        )}
      </div>
    </main>
  )
}
