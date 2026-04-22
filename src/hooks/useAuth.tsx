import { useEffect, useMemo, useState } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase, supabaseConfigured } from '../services/supabaseClient'

export type AuthState =
  | { status: 'loading'; session: null; user: null }
  | { status: 'signed_out'; session: null; user: null }
  | { status: 'signed_in'; session: Session; user: User }

export function useAuth() {
  const [state, setState] = useState<AuthState>({ status: 'loading', session: null, user: null })

  useEffect(() => {
    if (!supabaseConfigured || !supabase) {
      setState({ status: 'signed_out', session: null, user: null })
      return
    }

    let mounted = true

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return
        const session = data.session ?? null
        if (!session) setState({ status: 'signed_out', session: null, user: null })
        else setState({ status: 'signed_in', session, user: session.user })
      })
      .catch(() => {
        if (!mounted) return
        setState({ status: 'signed_out', session: null, user: null })
      })

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return
      if (!session) setState({ status: 'signed_out', session: null, user: null })
      else setState({ status: 'signed_in', session, user: session.user })
    })

    return () => {
      mounted = false
      sub.subscription.unsubscribe()
    }
  }, [])

  return useMemo(() => state, [state])
}

