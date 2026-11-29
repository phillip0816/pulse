import { Component, useEffect, useState, type ReactNode } from 'react'
import { t } from '../i18n/es'

/** Placeholder cards shown while data loads (same shape as a bib, so nothing jumps). */
export function LoadingBibs({ count = 3 }: { count?: number }) {
  return (
    <div className="list" aria-busy="true" aria-label={t.app.loading}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="bib skeleton-bib">
          <div className="sk sk-num" />
          <div className="bib-body" style={{ gap: 8 }}>
            <div className="sk" style={{ width: '80%', height: 18 }} />
            <div className="sk" style={{ width: '60%', height: 14 }} />
            <div className="sk" style={{ width: '70%', height: 14 }} />
          </div>
        </div>
      ))}
    </div>
  )
}

/** Something failed to load: say what, and offer one way out. */
export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="empty" role="alert">
      <p style={{ margin: 0 }}>{message}</p>
      {onRetry && <button className="btn" onClick={onRetry}>{t.app.retry}</button>}
    </div>
  )
}

/** Thin bar at the top while the phone has no connection. */
export function OfflineBanner() {
  const [online, setOnline] = useState(() => navigator.onLine)
  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])
  return online ? null : <div className="offline" role="status">{t.app.offline}</div>
}

/** Last line of defence: if a screen crashes, show a way back instead of a blank page. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: unknown) {
    console.error(error)
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="screen no-tabs">
        <h1 className="display display-l">{t.app.crashTitle}</h1>
        <p className="muted" style={{ margin: 0 }}>{t.app.crashBody}</p>
        <button className="btn btn-primary btn-block" onClick={() => window.location.assign('/')}>{t.app.crashAction}</button>
      </main>
    )
  }
}
