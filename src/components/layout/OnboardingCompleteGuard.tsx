import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useProfile } from '../../hooks/useProfile'
import { supabaseConfigured } from '../../services/supabaseClient'

/**
 * For signed-in app sections that require a finished onboarding (dashboard + new app pages).
 */
export function OnboardingCompleteGuard() {
  const { status, isOnboarded } = useProfile()
  const location = useLocation()

  if (!supabaseConfigured) {
    return <Outlet />
  }

  if (status === 'loading') {
    return <div className="mx-auto max-w-md px-4 py-16 text-center text-sm text-slate-600">Loading…</div>
  }

  if (!isOnboarded) {
    return <Navigate to="/onboarding" replace state={{ from: location.pathname }} />
  }

  return <Outlet />
}
