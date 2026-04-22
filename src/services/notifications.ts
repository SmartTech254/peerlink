import { requireSupabase } from './supabaseClient'
import type { NotificationRow } from '../types/peerlink'

export async function listMyNotifications() {
  const supabase = requireSupabase()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not signed in')
  const { data, error } = await supabase
    .from('notifications')
    .select('id, user_id, type, title, body, read, link, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(100)
  if (error) {
    if ((error as { code?: string }).code === '42P01') return [] as NotificationRow[]
    throw error
  }
  return (data ?? []) as NotificationRow[]
}

export async function markRead(id: string) {
  const supabase = requireSupabase()
  const { error } = await supabase.from('notifications').update({ read: true }).eq('id', id)
  if (error) throw error
}
