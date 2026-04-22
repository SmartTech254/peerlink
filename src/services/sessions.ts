import { requireSupabase } from './supabaseClient'
import type { SessionRow } from '../types/peerlink'

export async function listMySessions() {
  const supabase = requireSupabase()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not signed in')
  const { data, error } = await supabase
    .from('sessions')
    .select('id, host_id, guest_id, title, start_at, status, created_at')
    .or(`host_id.eq.${user.id},guest_id.eq.${user.id}`)
    .order('start_at', { ascending: true })
  if (error) {
    if ((error as { code?: string }).code === '42P01') return [] as SessionRow[]
    throw error
  }
  return (data ?? []) as SessionRow[]
}

export async function createSession(input: { guestId: string; title?: string; startAt: string }) {
  const supabase = requireSupabase()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not signed in')
  const { data, error } = await supabase
    .from('sessions')
    .insert({
      host_id: user.id,
      guest_id: input.guestId,
      title: input.title ?? null,
      start_at: input.startAt,
      status: 'upcoming',
    })
    .select('id')
    .single()
  if (error) throw error
  return data
}

export async function resolveName(userId: string) {
  const supabase = requireSupabase()
  const { data, error } = await supabase.from('profiles').select('full_name, email').eq('id', userId).maybeSingle()
  if (error) {
    if ((error as { code?: string }).code === '42P01') return 'Peer'
    throw error
  }
  const row = data as { full_name: string | null; email: string | null } | null
  return row?.full_name || row?.email || 'Peer'
}
