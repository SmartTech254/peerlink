import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useProfile } from '../../hooks/useProfile'
import { supabaseConfigured } from '../../services/supabaseClient'

type Props = { children: React.ReactNode }

/**
 * Renders children only for authenticated users whose profile has `is_admin === true`
 * in Supabase. Everyone else is redirected (students → dashboard, signed-out → login).
 */
export function RequireAdmin({ children }: Props) {
  const auth = useAuth()
  const { status, profile } = useProfile()
  const location = useLocation()

  if (!supabaseConfigured) {
    return <Navigate to="/settings" replace />
  }

  if (auth.status === 'loading' || status === 'loading') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-2 bg-slate-950 px-4 text-sm text-slate-400">
        <span className="inline-flex h-5 w-5 animate-pulse rounded-full bg-amber-500/40" aria-hidden />
        <span>Verifying administrator access…</span>
      </div>
    )
  }

  if (auth.status === 'signed_out') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  if (profile?.is_admin !== true) {
    return <Navigate to="/dashboard" replace state={{ adminDenied: true }} />
  }

  return <>{children}</>
}
