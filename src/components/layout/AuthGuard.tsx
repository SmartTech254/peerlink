import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { supabaseConfigured } from '../../services/supabaseClient'

export function AuthGuard() {
  const auth = useAuth()
  const location = useLocation()

  if (!supabaseConfigured) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center text-sm text-slate-700">
        Supabase isn’t configured yet. Add your credentials in <code className="rounded bg-slate-100 px-1">.env</code>{' '}
        to enable auth-protected pages.
      </div>
    )
  }

  if (auth.status === 'loading') {
    return <div className="mx-auto max-w-md px-4 py-16 text-center text-sm text-slate-600">Loading…</div>
  }

  if (auth.status === 'signed_out') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return <Outlet />
}

