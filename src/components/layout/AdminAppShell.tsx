import { Link, NavLink, Outlet } from 'react-router-dom'
import { allowStudentShellInSession } from '../../lib/peerlinkShellAccess'
import { clsx } from 'clsx'
import { signOut } from '../../services/auth'
import { useAuth } from '../../hooks/useAuth'

const nav = [
  { to: '/admin', label: 'Dashboard', end: true, desc: 'Overview & totals' },
  { to: '/admin/users', label: 'Users', end: false, desc: 'Directory & details' },
  { to: '/admin/skills', label: 'Skills', end: false, desc: 'Skill inventory' },
  { to: '/admin/sessions', label: 'Sessions', end: false, desc: 'All peer sessions' },
  { to: '/admin/reports', label: 'Reports', end: false, desc: 'Analytics snapshot' },
] as const

export function AdminAppShell() {
  const auth = useAuth()
  const name =
    auth.status === 'signed_in' ? (auth.user.user_metadata?.full_name as string | undefined) ?? auth.user.email : ''
  const initial = (name && name[0]?.toUpperCase()) || 'A'

  return (
    <div className="flex h-dvh min-h-0 max-h-dvh flex-col overflow-hidden bg-slate-950 text-slate-100">
      <header className="z-30 shrink-0 border-b border-amber-500/20 bg-slate-900/95 shadow-lg shadow-amber-950/20 backdrop-blur-md">
        <div className="mx-auto flex h-14 w-full max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-amber-400 to-orange-600 text-slate-950 shadow-md ring-1 ring-amber-400/50">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v7.8z" />
              </svg>
            </span>
            <div className="min-w-0">
              <div className="text-sm font-bold tracking-tight text-amber-100">PeerLink Admin</div>
              <div className="text-[10px] font-medium uppercase tracking-wider text-amber-200/85">Control panel</div>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Link
              to="/dashboard"
              onClick={() => allowStudentShellInSession()}
              className="rounded-lg border border-slate-600/80 bg-slate-800/80 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-amber-500/40 hover:bg-slate-800 hover:text-white"
            >
              ← Student app
            </Link>
            <div className="hidden h-8 w-px bg-slate-600 sm:block" aria-hidden />
            <div className="hidden items-center gap-2 sm:flex">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-500/20 text-xs font-bold text-amber-200 ring-1 ring-amber-500/30">
                {initial}
              </div>
              <span className="max-w-[120px] truncate text-xs text-slate-200">{name}</span>
            </div>
            <button
              type="button"
              onClick={() => void signOut()}
              className="rounded-lg border border-red-500/20 bg-red-950/30 px-3 py-2 text-xs font-medium text-red-200/90 transition hover:bg-red-950/50"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex min-h-0 w-full max-w-[1600px] flex-1 flex-col overflow-hidden lg:flex-row">
        <aside className="w-full shrink-0 border-b border-slate-800 bg-slate-900/50 lg:flex lg:w-64 lg:flex-col lg:border-b-0 lg:border-r lg:border-slate-800">
          <nav
            className="flex gap-0.5 overflow-x-auto p-3 lg:flex-1 lg:flex-col lg:gap-1 lg:overflow-y-auto lg:overflow-x-hidden lg:p-4"
            aria-label="Admin"
          >
            {nav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  clsx(
                    'whitespace-nowrap rounded-xl px-3 py-2.5 text-left text-sm font-medium transition',
                    isActive
                      ? 'bg-amber-500/20 text-amber-50 ring-1 ring-amber-400/40'
                      : 'text-slate-200 hover:bg-slate-800/90 hover:text-white',
                  )
                }
              >
                <span className="block">{item.label}</span>
                <span className="mt-0.5 block text-[10px] font-normal text-slate-400 lg:block">{item.desc}</span>
              </NavLink>
            ))}
          </nav>
        </aside>

        <main className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto bg-slate-950 p-4 sm:p-6 lg:p-8">
          <div className="w-full max-w-[1600px]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
