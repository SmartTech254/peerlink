import { Link, NavLink, Outlet } from 'react-router-dom'
import { Container } from './Container'
import { clsx } from 'clsx'

const items = [
  { to: '/explore', label: 'Explore' },
  { to: '/matches', label: 'Matches' },
  { to: '/messages', label: 'Messages' },
  { to: '/sessions', label: 'Sessions' },
  { to: '/sessions/book', label: 'Book' },
  { to: '/community', label: 'Community' },
  { to: '/notifications', label: 'Alerts' },
  { to: '/profile', label: 'Profile' },
  { to: '/settings', label: 'Settings' },
  { to: '/admin', label: 'Admin' },
] as const

export function PeerlinkAppShell() {
  return (
    <div className="min-h-[calc(100vh-76px)] bg-[#f6f7fb]">
      <div className="border-b border-slate-200/80 bg-white/80 backdrop-blur">
        <Container>
          <nav className="flex flex-wrap gap-1 py-2">
            {items.map((x) => (
              <NavLink
                key={x.to}
                to={x.to}
                className={({ isActive }) =>
                  clsx(
                    'rounded-lg px-3 py-1.5 text-sm font-medium transition',
                    isActive ? 'bg-brand-50 text-brand-800 ring-1 ring-brand-100' : 'text-slate-600 hover:bg-slate-50',
                  )
                }
                end={x.to === '/admin' || x.to === '/sessions'}
              >
                {x.label}
              </NavLink>
            ))}
            <Link
              to="/dashboard"
              className="ml-auto self-center text-sm font-medium text-slate-500 hover:text-slate-800"
            >
              Home dashboard
            </Link>
          </nav>
        </Container>
      </div>
      <Outlet />
    </div>
  )
}
