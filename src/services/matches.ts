import { requireSupabase } from './supabaseClient'
import type { MatchRow } from '../types/peerlink'

export async function fetchMyMatches() {
  const supabase = requireSupabase()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not signed in')
  const { data, error } = await supabase.rpc('get_user_matches', { p_user_id: user.id } as never)
  if (error) {
    if ((error as { code?: string }).code === '42883') return [] as MatchRow[]
    throw error
  }
  return (data ?? []) as MatchRow[]
}
