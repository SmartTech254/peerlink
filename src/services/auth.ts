import type { Provider, Session, User } from '@supabase/supabase-js'
import { requireSupabase } from './supabaseClient'

/**
 * @returns `session` is null when email confirmation is required before sign-in.
 */
export async function signUpWithEmail(opts: { email: string; password: string; fullName: string }): Promise<{
  user: User | null
  session: Session | null
}> {
  const supabase = requireSupabase()
  const { data, error } = await supabase.auth.signUp({
    email: opts.email,
    password: opts.password,
    options: {
      data: {
        full_name: opts.fullName,
      },
    },
  })
  if (error) throw error
  if (!data) throw new Error('No response from sign up')
  return { user: data.user, session: data.session }
}

export async function signInWithEmail(opts: { email: string; password: string }) {
  const supabase = requireSupabase()
  const { data, error } = await supabase.auth.signInWithPassword({
    email: opts.email,
    password: opts.password,
  })
  if (error) throw error
  return data
}

export async function signInWithProvider(provider: Provider) {
  const supabase = requireSupabase()
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
  })
  if (error) throw error
  return data
}

export async function signOut() {
  const supabase = requireSupabase()
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}

export async function getCurrentUser(): Promise<User | null> {
  const supabase = requireSupabase()
  const { data, error } = await supabase.auth.getUser()
  if (error) return null
  return data.user
}

