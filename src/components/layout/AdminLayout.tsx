import { NavLink, Navigate, Outlet } from 'react-router-dom'
import { useProfile } from '../../hooks/useProfile'
import { Container } from './Container'
import { clsx } from 'clsx'
import { supabaseConfigured } from '../../services/supabaseClient'

const sub = [
  { to: '/admin', end: true, label: 'Dashboard' },
  { to: '/admin/users', label: 'Users' },
  { to: '/admin/skills', label: 'Skills' },
  { to: '/admin/reports', label: 'Reports' },
] as const

export function AdminLayout() {
  const { status, profile } = useProfile()

  if (!supabaseConfigured) {
    return <Navigate to="/settings" replace />
  }

  if (status === 'loading') {
    return <div className="mx-auto max-w-md px-4 py-16 text-center text-sm text-slate-600">Loading…</div>
  }

  if (!profile?.is_admin) {
    return <Navigate to="/explore" replace />
  }

  return (
    <div>
      <div className="border-b border-amber-200/60 bg-amber-50/80">
        <Container>
          <div className="py-2 text-sm font-semibold text-amber-950">Admin</div>
          <nav className="flex flex-wrap gap-1 pb-2">
            {sub.map((x) => (
              <NavLink
                key={x.to}
                to={x.to}
                end={'end' in x ? x.end : false}
                className={({ isActive }) =>
                  clsx(
                    'rounded-lg px-3 py-1.5 text-sm font-medium transition',
                    isActive ? 'bg-white text-amber-900 ring-1 ring-amber-200' : 'text-amber-900/80 hover:bg-white/50',
                  )
                }
              >
                {x.label}
              </NavLink>
            ))}
          </nav>
        </Container>
      </div>
      <Outlet />
    </div>
  )
}
