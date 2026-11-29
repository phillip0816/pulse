import { t } from '../i18n/es'

// Temporary screen for tabs built in later milestones.
export function Placeholder({ title }: { title: string }) {
  return (
    <main className="screen fade-in">
      <h1 className="display display-l">{title}</h1>
      <p className="muted">{t.app.comingSoon}</p>
    </main>
  )
}
