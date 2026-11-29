import { useNavigate } from 'react-router'
import { t } from '../i18n/es'

// Back button for screens behind the tabs. Falls back to `fallback`
// when the page was opened directly (no history to go back to).
export function BackBar({ fallback = '/' }: { fallback?: string }) {
  const navigate = useNavigate()
  const goBack = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate(fallback, { replace: true }))
  return (
    <div className="topbar">
      <button className="back-btn" onClick={goBack} aria-label={t.group.back}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        {t.group.back}
      </button>
    </div>
  )
}
