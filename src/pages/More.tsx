import { Link } from 'react-router-dom'
import { ChevronRight, Lightbulb, Settings, Timer } from 'lucide-react'

const links = [
  { to: '/lights', icon: Lightbulb, label: 'Lampes', hint: 'Toutes les lampes, avec filtres' },
  { to: '/routines', icon: Timer, label: 'Routines', hint: 'Automatisations' },
  { to: '/settings', icon: Settings, label: 'Réglages', hint: 'Pont Hue et configuration' },
]

export default function More() {
  return (
    <div className="flex flex-col">
      <header className="px-4 pt-6 pb-4">
        <h1 className="text-2xl font-bold text-white">Plus</h1>
      </header>
      <ul className="px-4 flex flex-col gap-3">
        {links.map(({ to, icon: Icon, label, hint }) => (
          <li key={to}>
            <Link
              to={to}
              className="flex items-center gap-4 bg-bg-card rounded-2xl px-4 min-h-[64px] hover:bg-bg-hover"
            >
              <Icon size={22} className="text-accent-orange shrink-0" />
              <span className="flex-1 min-w-0">
                <span className="block font-semibold text-white">{label}</span>
                <span className="block text-xs text-text-secondary">{hint}</span>
              </span>
              <ChevronRight size={18} className="text-text-muted shrink-0" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
