import { Navigate } from 'react-router-dom'
import { useProfile } from '../../hooks/useProfile'
import { OnboardingPage } from '../../pages/OnboardingPage'
import { supabaseConfigured } from '../../services/supabaseClient'

/**
 * Renders the existing Onboarding page, or redirects when onboarding is already done.
 * Keeps the original Onboarding page file unmodified.
 */
export function OnboardingPageWrapper() {
  const { status, isOnboarded } = useProfile()

  if (!supabaseConfigured) {
    return <OnboardingPage />
  }

  if (status === 'loading') {
    return <div className="mx-auto max-w-md px-4 py-16 text-center text-sm text-slate-600">Loading…</div>
  }

  if (isOnboarded) {
    return <Navigate to="/dashboard" replace />
  }

  return <OnboardingPage />
}
