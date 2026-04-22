import { requireSupabase } from './supabaseClient'

export async function updatePassword(newPassword: string) {
  if (newPassword.length < 8) throw new Error('Password must be at least 8 characters')
  const supabase = requireSupabase()
  const { error } = await supabase.auth.updateUser({ password: newPassword })
  if (error) throw error
}
