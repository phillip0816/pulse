import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { t } from '../i18n/es'

// Email + password. One screen, toggles between "Entrar" and "Crear cuenta".
export function SignIn() {
  const [mode, setMode] = useState<'signIn' | 'signUp'>('signUp')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setNotice(null)
    const { data, error } =
      mode === 'signIn'
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password })
    setBusy(false)
    if (error) {
      const code = error.code ?? ''
      if (code === 'invalid_credentials') setError(t.auth.errors.invalid)
      else if (code === 'user_already_exists') setError(t.auth.errors.exists)
      else if (code === 'weak_password') setError(t.auth.errors.weak)
      else setError(t.auth.errors.generic)
      return
    }
    // If the project requires email confirmation, sign-up returns no session.
    if (mode === 'signUp' && !data.session) setNotice(t.auth.checkEmail)
    // Otherwise AuthProvider sees the new session and the app moves on.
  }

  const isSignUp = mode === 'signUp'
  return (
    <main className="screen no-tabs fade-in">
      <div style={{ marginTop: '8vh' }}>
        <h1 className="display display-xl">{t.app.name}</h1>
        <p className="muted" style={{ fontSize: 20, margin: '8px 0 0' }}>{t.app.tagline}</p>
      </div>

      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 16 }}>
        <h2 className="display display-m">{isSignUp ? t.auth.signUpTitle : t.auth.signInTitle}</h2>
        <div className="field">
          <label htmlFor="email">{t.auth.email}</label>
          <input id="email" className="input" type="email" autoComplete="email" inputMode="email" required
            value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="password">{t.auth.password}</label>
          <input id="password" className="input" type="password" required minLength={6}
            autoComplete={isSignUp ? 'new-password' : 'current-password'}
            value={password} onChange={(e) => setPassword(e.target.value)} />
          {isSignUp && <span className="hint">{t.auth.passwordHint}</span>}
        </div>
        {error && <div className="error" role="alert">{error}</div>}
        {notice && <div className="hint" role="status">{notice}</div>}
        <button className="btn btn-primary btn-block" disabled={busy}>
          {isSignUp ? t.auth.signUp : t.auth.signIn}
        </button>
      </form>

      <button className="link-btn" onClick={() => { setMode(isSignUp ? 'signIn' : 'signUp'); setError(null); setNotice(null) }}>
        {isSignUp ? t.auth.toSignIn : t.auth.toSignUp}
      </button>
    </main>
  )
}
