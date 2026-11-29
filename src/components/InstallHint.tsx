import { useEffect, useState } from 'react'
import { t } from '../i18n/es'

// Chrome/Android fire "beforeinstallprompt": we keep it and show our own button.
// iOS Safari has no install API, so we explain the Share → Add to Home Screen step.
type InstallEvent = Event & { prompt: () => Promise<void> }

const DISMISS_KEY = 'pulse.installDismissed'

function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
}
function isIosSafari() {
  const ua = navigator.userAgent
  return /iPhone|iPad|iPod/.test(ua) && /Safari/.test(ua) && !/CriOS|FxiOS/.test(ua)
}

export function InstallHint() {
  const [event, setEvent] = useState<InstallEvent | null>(null)
  const [dismissed, setDismissed] = useState(() => {
    try { return localStorage.getItem(DISMISS_KEY) === '1' } catch { return false }
  })

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault()
      setEvent(e as InstallEvent)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    return () => window.removeEventListener('beforeinstallprompt', onPrompt)
  }, [])

  const dismiss = () => {
    setDismissed(true)
    try { localStorage.setItem(DISMISS_KEY, '1') } catch { /* private mode: fine */ }
  }

  if (dismissed || isStandalone() || (!event && !isIosSafari())) return null
  return (
    <div className="install">
      <div className="install-row">
        <img src="/pwa-192.png" alt="" />
        <div>
          <strong>{t.install.title}</strong>
          <div className="hint">{event ? t.install.android : t.install.ios}</div>
        </div>
      </div>
      <div className="admin-tools">
        <button className="btn" onClick={dismiss}>{t.install.dismiss}</button>
        {event && (
          <button className="btn btn-primary" onClick={async () => { await event.prompt(); setEvent(null) }}>
            {t.install.androidButton}
          </button>
        )}
      </div>
    </div>
  )
}
