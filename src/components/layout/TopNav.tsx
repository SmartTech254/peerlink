import { Link } from 'react-router-dom'
import { Button } from '../ui/Button'
import { signOut } from '../../services/auth'
import { useProfile } from '../../hooks/useProfile'
import { clearStudentShellAccess } from '../../lib/peerlinkShellAccess'
import type { User } from '@supabase/supabase-js'

export function TopNav({ user }: { user: User | null }) {
  const { profile, status } = useProfile()
  const showAdmin = user && status === 'ready' && profile?.is_admin
  return (
    <header
      className="sticky top-0 z-30 overflow-hidden rounded-b-[28px] border-b border-white/10 bg-[#070717]/70 shadow-[0_10px_40px_rgba(0,0,0,0.35)] backdrop-blur"
    >
      <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-16">
        <div className="flex h-[76px] items-center justify-start gap-4">
          <Link
            to="/"
            className="flex items-center gap-3 font-semibold text-white"
          >
            <span
              className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500/80 to-fuchsia-500/50 text-white ring-1 ring-white/15 shadow-[0_12px_30px_rgba(124,58,237,0.35)]"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="text-white">
                <path d="M13 2L3 14h8l-1 8 11-14h-8l0-6Z" fill="currentColor" opacity="0.95" />
              </svg>
            </span>
            <div className="leading-tight">
              <div className="text-base tracking-tight">PeerLink</div>
              <div className="text-xs font-medium text-white/60">Campus skill exchange</div>
            </div>
          </Link>

          <nav className="ml-auto flex items-center gap-2">
            {user ? (
              <>
                <div className="hidden items-center gap-1 md:flex">
                  <Link
                    to="/explore"
                    className="rounded-lg px-3 py-2 text-sm font-medium text-white/90 hover:bg-white/10"
                  >
                    Explore
                  </Link>
                  <Link
                    to="/messages"
                    className="rounded-lg px-3 py-2 text-sm font-medium text-white/90 hover:bg-white/10"
                  >
                    Messages
                  </Link>
                </div>
                <Link
                  to="/dashboard"
                  className="rounded-lg px-3 py-2 text-sm font-medium text-white/90 hover:bg-white/10"
                >
                  Dashboard
                </Link>
                {showAdmin ? (
                  <Link
                    to="/admin"
                    onClick={() => clearStudentShellAccess()}
                    className="rounded-lg border border-amber-400/30 bg-amber-500/15 px-3 py-2 text-sm font-medium text-amber-100 hover:bg-amber-500/25"
                  >
                    Admin panel
                  </Link>
                ) : null}
                <Button
                  variant="ghost"
                  className="h-11 rounded-xl bg-white/5 px-5 text-white ring-1 ring-white/10 hover:bg-white/10"
                  onClick={() => void signOut()}
                >
                  Sign out
                </Button>
              </>
            ) : (
              <>
                <div className="hidden items-center gap-1 rounded-full bg-white/5 p-1 ring-1 ring-white/10 md:flex">
                  {[
                    { label: 'Home', to: '/' },
                    { label: 'About', to: '/#about' },
                    { label: 'Skills', to: '/#skills' },
                    { label: 'Contact', to: '/#contact' },
                  ].map((x) => (
                    <a
                      key={x.label}
                      href={x.to}
                      className="rounded-full px-3 py-2 text-sm font-medium text-white/80 hover:bg-white/10 hover:text-white"
                    >
                      {x.label}
                    </a>
                  ))}
                </div>

                <Link to="/login">
                  <Button
                    variant="ghost"
                    className="h-11 rounded-xl bg-white/5 px-5 text-white ring-1 ring-white/10 hover:bg-white/10"
                  >
                    Login
                  </Button>
                </Link>
                <Link to="/register">
                  <Button className="h-11 rounded-xl bg-brand-600 px-5 text-white hover:bg-brand-700">
                    Get started
                  </Button>
                </Link>
              </>
            )}
          </nav>
        </div>
      </div>
    </header>
  )
}

