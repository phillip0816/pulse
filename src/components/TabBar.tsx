import { NavLink } from 'react-router'
import { t } from '../i18n/es'

const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

const TABS = [
  {
    to: '/',
    label: t.tabs.discover,
    icon: <><circle cx="11" cy="11" r="6" /><path d="M20 20l-4.5-4.5" /></>,
  },
  {
    to: '/mis-grupos',
    label: t.tabs.myGroups,
    icon: <><circle cx="9" cy="9" r="3.5" /><circle cx="16.5" cy="10" r="2.5" /><path d="M3 19c.8-3 3.2-4.5 6-4.5s5.2 1.5 6 4.5M15 15c2.5 0 4.5 1.2 5.5 4" /></>,
  },
  {
    to: '/crear',
    label: t.tabs.create,
    icon: <><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M12 8v8M8 12h8" /></>,
  },
  {
    to: '/perfil',
    label: t.tabs.profile,
    icon: <><circle cx="12" cy="8.5" r="3.5" /><path d="M5 20c1-4 3.8-6 7-6s6 2 7 6" /></>,
  },
]

export function TabBar() {
  return (
    <nav className="tabbar" aria-label="Principal">
      {TABS.map((tab) => (
        <NavLink key={tab.to} to={tab.to} end={tab.to === '/'} className={({ isActive }) => 'tab' + (isActive ? ' active' : '')}>
          <svg viewBox="0 0 24 24" {...stroke} aria-hidden="true">{tab.icon}</svg>
          {tab.label}
        </NavLink>
      ))}
    </nav>
  )
}
