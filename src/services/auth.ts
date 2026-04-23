import type { Provider, Session, User } from '@supabase/supabase-js'
import { clearStudentShellAccess } from '../lib/peerlinkShellAccess'
import { requireSupabase } from './supabaseClient'

/**
 * User-facing text for failed auth calls. Supabase may say an address is "invalid" when
 * the project has email domain allowlisting — that is configured in the dashboard, not here.
 */
export function formatAuthError(err: unknown, fallback: string) {
  const msg = err && typeof err === 'object' && 'message' in err && typeof (err as { message: string }).message === 'string'
    ? (err as { message: string }).message
    : fallback
  if (/email address.*is invalid|invalid email/i.test(msg)) {
    return `${msg} If the address is correct, open the Supabase dashboard → Authentication → Providers → Email and turn off “Only allow specific domains” (or add your domain to the list).`
  }
  return msg
}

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
  clearStudentShellAccess()
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}

export async function getCurrentUser(): Promise<User | null> {
  const supabase = requireSupabase()
  const { data, error } = await supabase.auth.getUser()
  if (error) return null
  return data.user
}

