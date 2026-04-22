import { useEffect, useMemo, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { useAuth } from './useAuth'
import { fetchProfileRow } from '../services/profile'
import { supabaseConfigured } from '../services/supabaseClient'
import { profileFromUser, type PeerProfile } from '../types/peerlink'

function mergedOnboarded(profile: PeerProfile, user: User) {
  return profile.onboarded || Boolean(user.user_metadata?.onboarded)
}

/**
 * Merges `profiles` table row with `auth` user; used for onboarding + admin.
 */
export function useProfile() {
  const auth = useAuth()
  const [profile, setProfile] = useState<PeerProfile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (auth.status === 'loading') {
      return
    }

    if (auth.status !== 'signed_in') {
      setProfile(null)
      setLoading(false)
      return
    }

    const user = auth.user
    let cancelled = false
    setLoading(true)

    if (!supabaseConfigured) {
      setProfile(profileFromUser(user))
      setLoading(false)
      return
    }

    fetchProfileRow(user.id)
      .then((row) => {
        if (cancelled) return
        setProfile(row ? { ...row, onboarded: mergedOnboarded(row, user) } : { ...profileFromUser(user) })
      })
      .catch(() => {
        if (cancelled) return
        setProfile(profileFromUser(user))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [auth])

  const status = useMemo((): 'loading' | 'ready' => {
    if (auth.status === 'loading') return 'loading'
    if (auth.status === 'signed_in' && loading) return 'loading'
    return 'ready'
  }, [auth.status, loading])

  const isOnboarded = useMemo(() => {
    if (auth.status !== 'signed_in' || !profile) return false
    return mergedOnboarded(profile, auth.user)
  }, [auth, profile])

  return {
    status,
    profile,
    user: auth.status === 'signed_in' ? auth.user : null,
    isOnboarded,
  }
}
