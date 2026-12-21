import { Link, useLocation } from 'react-router-dom'
import { Home, LayoutGrid, Palette, Menu } from 'lucide-react'

const MORE_PATHS = ['/more', '/lights', '/routines', '/settings']

const items = [
  { to: '/', icon: Home, label: 'Accueil', match: (p: string) => p === '/' },
  { to: '/rooms', icon: LayoutGrid, label: 'Pièces', match: (p: string) => p.startsWith('/rooms') },
  { to: '/scenes', icon: Palette, label: 'Scènes', match: (p: string) => p.startsWith('/scenes') },
  {
    to: '/more',
    icon: Menu,
    label: 'Plus',
    match: (p: string) => MORE_PATHS.some((m) => p.startsWith(m)),
  },
]

/** Navigation basse, visible uniquement sur téléphone (< md). */
export default function BottomNav() {
  const { pathname } = useLocation()

  return (
    <nav
      aria-label="Navigation principale"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-bg-sidebar border-t border-white/10 pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="flex">
        {items.map(({ to, icon: Icon, label, match }) => {
          const active = match(pathname)
          return (
            <li key={to} className="flex-1 min-w-0">
              <Link
                to={to}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-0.5 h-16 text-[11px] font-medium ${
                  active ? 'text-accent-orange' : 'text-text-secondary'
                }`}
              >
                <Icon size={22} />
                <span className={active ? 'underline underline-offset-4' : ''}>{label}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
