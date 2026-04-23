import { useEffect, useMemo, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { clsx } from 'clsx'
import { signOut } from '../../services/auth'
import { useAuth } from '../../hooks/useAuth'
import { useProfile } from '../../hooks/useProfile'
import { isStudentShellAllowedInSession } from '../../lib/peerlinkShellAccess'

type SubItem = { to: string; label: string; end?: boolean }
type NavSection =
  | { id: 'dash'; to: string; label: string; end?: boolean; icon: 'dash' }
  | {
      id: string
      label: string
      icon: 'search' | 'users' | 'cal' | 'chat' | 'bell' | 'user'
      sub: SubItem[]
    }
  | { id: string; to: string; label: string; icon: 'chat' | 'bell' | 'flag'; end?: boolean }

function pathMatchesSub(pathname: string, to: string, end?: boolean) {
  if (end) return pathname === to
  return pathname === to || pathname.startsWith(`${to}/`)
}

function sectionHasActiveSub(pathname: string, sub: SubItem[]) {
  return sub.some((s) => pathMatchesSub(pathname, s.to, s.end))
}

const railIcon = {
  dash: (
    <path d="M4 4h6v6H4V4zm10 0h6v6h-6V4zM4 14h6v6H4v-6zm10 0h6v6h-6v-6z" fill="currentColor" />
  ),
  search: <path d="M15.5 14h-.8l-.3-.3a6.5 6.5 0 10-.7.7l.3.3v.8L20 21l1.5-1.5-5-5zM10 6a4 4 0 110 8 4 4 0 010-8z" fill="currentColor" />,
  users: (
    <path
      d="M8 5a2.5 2.5 0 100 5 2.5 2.5 0 000-5zm0 6c-1.5 0-4 .75-4 2.2V16h8v-2.8C12 11.75 9.5 11 8 11zm4.5-6a2.5 2.5 0 11-4 0 3.5 3.5 0 014 0zM14 12c.8 0 1.5.2 2 .5 1-1.2 3-2 3-2v2h-5v-1.4c.4-.1.8-.1 1.2-.1.7 0 1.4.1 1.8.2z"
      fill="currentColor"
    />
  ),
  cal: (
    <path
      d="M8 3v1H6a2 2 0 00-2 2v2h16V6a2 2 0 00-2-2h-2V3h-2v1h-2V3H8zm12 6H4v9a2 2 0 002 2h12a2 2 0 002-2V9zM9 12h2v2H9v-2z"
      fill="currentColor"
    />
  ),
  chat: (
    <path
      d="M4 4h16v9H6l-4 3V4a2 2 0 012-2zm2 1v6h8V5H6zm0 8h9v-1H6v1zm2-5h2v1H8V8z"
      fill="currentColor"
    />
  ),
  bell: <path d="M12 22a2 2 0 01-1.7-1h3.4A2 2 0 0112 22zm-7-4V11a7 7 0 1114 0v7H5z" fill="currentColor" />,
  user: <path d="M12 12a4 4 0 100-8 4 4 0 000 8zm-7 8a7 7 0 1114 0H5z" fill="currentColor" />,
  flag: <path d="M5 3v18h2v-7.2L18 8V5.5L7 3H5z" fill="currentColor" />,
} as const

function Icon({ name, className }: { name: keyof typeof railIcon; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      {railIcon[name]}
    </svg>
  )
}

function SubMenuBlock({
  open,
  onToggle,
  label,
  sub,
  navIcon: ri,
  pathname,
}: {
  open: boolean
  onToggle: () => void
  label: string
  sub: SubItem[]
  navIcon: keyof typeof railIcon
  pathname: string
}) {
  const anyActive = sectionHasActiveSub(pathname, sub)
  return (
    <div className="space-y-0.5">
      <button
        type="button"
        onClick={onToggle}
        className={clsx(
          'flex w-full items-center justify-between gap-2 rounded-2xl px-3 py-2 text-left text-sm font-medium transition duration-200',
          anyActive ? 'bg-white text-[#0c1929] shadow-[0_8px_24px_rgba(0,0,0,0.12)]' : 'text-slate-200/90 hover:bg-white/5',
        )}
        aria-expanded={open}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <span
            className={clsx(
              'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition duration-200',
              anyActive ? 'bg-sky-100 text-sky-800' : 'bg-white/5 text-slate-300',
            )}
          >
            <Icon name={ri} className="h-4 w-4" />
          </span>
          <span className="truncate">{label}</span>
        </span>
        <svg
          className={clsx('h-4 w-4 shrink-0 text-slate-400 transition-transform duration-300', open && 'rotate-180')}
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden
        >
          <path d="M7 10l5 5 5-5H7z" />
        </svg>
      </button>
      <div
        className={clsx(
          'grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none',
          open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
        )}
      >
        <div className="min-h-0 overflow-hidden">
          <ul className="ml-1 space-y-0.5 border-l border-white/10 py-1 pl-3">
            {sub.map((s) => (
              <li key={s.to}>
                <NavLink
                  to={s.to}
                  end={s.end}
                  className={({ isActive }) =>
                    clsx(
                      'block rounded-xl px-2.5 py-1.5 text-sm transition duration-200',
                      isActive
                        ? 'bg-white/15 font-medium text-white'
                        : 'text-slate-400 hover:bg-white/5 hover:text-slate-200',
                    )
                  }
                >
                  {s.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}

const sections: NavSection[] = [
  { id: 'dash', to: '/dashboard', label: 'Dashboard', end: true, icon: 'dash' },
  {
    id: 'connect',
    label: 'Connect',
    icon: 'search',
    sub: [
      { to: '/explore', label: 'Explore', end: true },
      { to: '/matches', label: 'Matches', end: true },
      { to: '/messages', label: 'Messages', end: true },
    ],
  },
  {
    id: 'sessions',
    label: 'Sessions',
    icon: 'cal',
    sub: [
      { to: '/sessions', label: 'All sessions', end: true },
      { to: '/sessions/book', label: 'Book', end: true },
    ],
  },
  { id: 'community', to: '/community', label: 'Community', end: true, icon: 'flag' },
  { id: 'alerts', to: '/notifications', label: 'Alerts', end: true, icon: 'bell' },
  {
    id: 'account',
    label: 'Account',
    icon: 'user',
    sub: [
      { to: '/profile', label: 'Profile', end: true },
      { to: '/settings', label: 'Settings', end: true },
      { to: '/feedback', label: 'Feedback', end: true },
    ],
  },
]

export function PeerlinkAppShell() {
  const auth = useAuth()
  const { profile, status: profileStatus } = useProfile()
  const isAdmin = profile?.is_admin === true
  const location = useLocation()
  const navigate = useNavigate()

  const pathname = location.pathname

  useEffect(() => {
    if (profileStatus !== 'ready' || profile?.is_admin !== true) return
    if (isStudentShellAllowedInSession()) return
    // Peer profiles use the same student shell (sidebar) for everyone, including admins previewing a user.
    if (pathname.startsWith('/users/')) return
    navigate('/admin', { replace: true })
  }, [profileStatus, profile, navigate, pathname])

  const [toggled, setToggled] = useState<Record<string, boolean>>({})

  const connectOpen = useMemo(() => {
    const sub = sections.find((s) => s.id === 'connect') as Extract<NavSection, { sub: SubItem[] }> | undefined
    return sub ? sectionHasActiveSub(pathname, sub.sub) : false
  }, [pathname])
  const sessionsOpen = useMemo(() => {
    const sub = sections.find((s) => s.id === 'sessions') as Extract<NavSection, { sub: SubItem[] }> | undefined
    return sub ? sectionHasActiveSub(pathname, sub.sub) : false
  }, [pathname])
  const accountOpen = useMemo(() => {
    const sub = sections.find((s) => s.id === 'account') as Extract<NavSection, { sub: SubItem[] }> | undefined
    return sub ? sectionHasActiveSub(pathname, sub.sub) : false
  }, [pathname])

  const openConnect = toggled['connect'] ?? connectOpen
  const openSessions = toggled['sessions'] ?? sessionsOpen
  const openAccount = toggled['account'] ?? accountOpen

  const name =
    auth.status === 'signed_in' ? (auth.user.user_metadata?.full_name as string | undefined) ?? auth.user.email : ''
  const initial = (name && name[0]?.toUpperCase()) || 'P'

  return (
    <div className="flex min-h-[calc(100vh-76px)] bg-[#eef1f7]">
      <aside
        className="sticky top-[76px] z-20 flex h-[calc(100vh-76px)] w-[248px] shrink-0 flex-col self-start border-r border-[#0a1628] bg-gradient-to-b from-[#0c1929] to-[#0a1424] text-white shadow-[8px_0_40px_rgba(8,20,40,0.25)]"
        style={{ minHeight: 'min(100vh - 76px, 100%)' }}
      >
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <div>
            <div className="border-b border-white/10 px-4 py-5">
              <Link to="/dashboard" className="flex items-center gap-2.5 transition-opacity duration-200 hover:opacity-90">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500/90 to-sky-500/80 text-white shadow-lg ring-1 ring-white/10">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
                    <path d="M13 2L3 14h8l-1 8 11-14h-8l0-6Z" fill="currentColor" />
                  </svg>
                </span>
                <div>
                  <div className="text-sm font-semibold tracking-tight">PeerLink</div>
                  <div className="text-[11px] font-medium text-slate-400">Campus skill exchange</div>
                </div>
              </Link>
            </div>

            <nav className="space-y-1 px-2 py-3" aria-label="App">
              {sections.map((s) => {
                if ('sub' in s) {
                  if (s.id === 'connect') {
                    return (
                      <SubMenuBlock
                        key={s.id}
                        open={openConnect}
                        onToggle={() => setToggled((t) => ({ ...t, connect: !openConnect }))}
                        label={s.label}
                        sub={s.sub}
                        navIcon={s.icon}
                        pathname={pathname}
                      />
                    )
                  }
                  if (s.id === 'sessions') {
                    return (
                      <SubMenuBlock
                        key={s.id}
                        open={openSessions}
                        onToggle={() => setToggled((t) => ({ ...t, sessions: !openSessions }))}
                        label={s.label}
                        sub={s.sub}
                        navIcon={s.icon}
                        pathname={pathname}
                      />
                    )
                  }
                  if (s.id === 'account') {
                    return (
                      <SubMenuBlock
                        key={s.id}
                        open={openAccount}
                        onToggle={() => setToggled((t) => ({ ...t, account: !openAccount }))}
                        label={s.label}
                        sub={s.sub}
                        navIcon={s.icon}
                        pathname={pathname}
                      />
                    )
                  }
                } else {
                  return (
                    <NavLink
                      key={s.id}
                      to={s.to}
                      end={s.end}
                      className={({ isActive }) =>
                        clsx(
                          'flex w-full items-center gap-2.5 rounded-2xl px-3 py-2 text-sm font-medium transition duration-200',
                          isActive
                            ? 'bg-white text-[#0c1929] shadow-[0_8px_24px_rgba(0,0,0,0.12)]'
                            : 'text-slate-200/90 hover:bg-white/5',
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <span
                            className={clsx(
                              'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition duration-200',
                              isActive ? 'bg-sky-100 text-sky-800' : 'bg-white/5 text-slate-300',
                            )}
                          >
                            <Icon name={s.icon} className="h-4 w-4" />
                          </span>
                          {s.label}
                        </>
                      )}
                    </NavLink>
                  )
                }
                return null
              })}
            </nav>
          </div>
        </div>

        <div className="shrink-0 space-y-2 border-t border-white/10 p-3">
          <div className="flex items-center gap-2.5 rounded-2xl bg-white/5 px-2 py-2 transition hover:bg-white/10">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-sky-400/80 to-brand-500/70 text-sm font-semibold text-white shadow">
              {initial}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-medium text-slate-200">{name || '…'}</div>
              <div className="truncate text-[11px] text-slate-500">{isAdmin ? 'Administrator' : 'Student'}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void signOut()}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/5 py-2.5 text-sm font-medium text-slate-200 transition duration-200 hover:border-white/20 hover:bg-white/10"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <path d="M10 17l-1.41-1.41L12.17 12H3v-2h9.17l-3.58-3.59L10 5l5 5-5 5zM19 3h-4v2h4v14h-4v2h6V3h-2z" />
            </svg>
            Sign out
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <div className="border-b border-slate-200/80 bg-white/80 px-4 py-3 backdrop-blur transition-colors duration-200 sm:px-5 lg:px-6">
          <div className="flex w-full max-w-[1600px] flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
            <div className="relative min-w-0 flex-1">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                  <path d="M15.5 14h-.8l-.3-.3A6.49 6.49 0 0016 9.5 6.5 6.5 0 109.5 16c.63 0 1.2-.1 1.7-.3l.3.3.8.8L20 20l1-1-4.5-4.5zM9.5 14A4.5 4.5 0 1114 9.5 4.5 4.5 0 019.5 14z" />
                </svg>
              </span>
              <input
                type="search"
                placeholder="Search"
                className="w-full rounded-full border border-slate-200/90 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-800 shadow-sm outline-none transition duration-200 placeholder:text-slate-400 focus:border-sky-300 focus:ring-2 focus:ring-sky-200/60"
                aria-label="Search"
                readOnly
                onFocus={(e) => e.currentTarget.blur()}
              />
            </div>
            <div className="flex shrink-0 items-center gap-2 sm:ml-auto">
              <div className="hidden items-center gap-1 rounded-full border border-slate-200/80 bg-slate-50/90 px-2 py-1.5 text-xs font-medium text-slate-600 sm:flex">
                EN
                <span className="text-slate-400">▾</span>
              </div>
              <Link
                to="/messages"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200/80 bg-white text-slate-600 transition duration-200 hover:border-sky-200 hover:bg-sky-50 hover:text-sky-800"
                title="Messages"
              >
                <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                  <path d="M4 4h16v9H6l-4 3V4a2 2 0 012-2zm2 1v6h8V5H6z" />
                </svg>
              </Link>
              <Link
                to="/notifications"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200/80 bg-white text-slate-600 transition duration-200 hover:border-sky-200 hover:bg-sky-50 hover:text-sky-800"
                title="Notifications"
              >
                <Icon name="bell" className="h-[18px] w-[18px]" />
              </Link>
              <div className="flex min-w-0 items-center gap-2 rounded-full border border-slate-200/80 bg-white py-1 pl-1 pr-3 shadow-sm">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-sky-400/80 to-brand-500/70 text-sm font-semibold text-white">
                  {initial}
                </div>
                <div className="min-w-0 hidden sm:block">
                  <div className="truncate text-sm font-medium text-slate-800">{name?.split(' ')[0] ?? 'You'}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <main className="w-full max-w-[1600px] px-4 py-6 transition-opacity duration-300 sm:px-5 lg:px-6">
          <div className="transition-all duration-300 ease-out motion-reduce:transform-none">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
