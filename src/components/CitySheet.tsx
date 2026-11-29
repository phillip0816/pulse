import { CITIES } from '../lib/cities'
import { t } from '../i18n/es'

// Bottom sheet to switch city. Tapping the backdrop closes it.
export function CitySheet({ current, onPick, onClose }: { current: string; onPick: (key: string) => void; onClose: () => void }) {
  return (
    <>
      <div className="sheet-backdrop" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true" aria-label={t.discover.chooseCity}>
        <h2 className="display display-m">{t.discover.chooseCity}</h2>
        <div className="choices">
          {CITIES.map((c) => (
            <button key={c.key} type="button" className="choice" aria-pressed={current === c.key} onClick={() => onPick(c.key)}>
              {c.name} <small>{c.country}</small>
            </button>
          ))}
        </div>
      </div>
    </>
  )
}
