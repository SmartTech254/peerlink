import { requireSupabase } from './supabaseClient'

export async function getOrCreateConversation(otherUserId: string) {
  const supabase = requireSupabase()
  const { data, error } = await supabase.rpc('get_or_create_dm', { p_other_user_id: otherUserId })
  if (error) throw error
  return data as string
}

export type ConversationListItem = {
  conversationId: string
  otherUserId: string
  otherName: string
  otherAvatar: string | null
  lastBody: string | null
  lastAt: string | null
}

export async function listConversationsForMe(): Promise<ConversationListItem[]> {
  const supabase = requireSupabase()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not signed in')

  const { data: mine, error: mErr } = await supabase
    .from('conversation_participants')
    .select('conversation_id')
    .eq('user_id', user.id)
  if (mErr) {
    if ((mErr as { code?: string }).code === '42P01') return []
    throw mErr
  }
  const ids = (mine ?? []).map((r) => (r as { conversation_id: string }).conversation_id)
  if (!ids.length) return []

  const { data: allParts, error: pErr } = await supabase
    .from('conversation_participants')
    .select('conversation_id, user_id')
    .in('conversation_id', ids)
  if (pErr) throw pErr

  const otherByConv = new Map<string, string>()
  for (const row of (allParts ?? []) as { conversation_id: string; user_id: string }[]) {
    if (row.user_id === user.id) continue
    otherByConv.set(row.conversation_id, row.user_id)
  }

  const userIds = [...new Set(otherByConv.values())]
  const { data: profiles, error: prErr } = await supabase
    .from('profiles')
    .select('id,full_name,avatar_url')
    .in('id', userIds)
  if (prErr) {
    if ((prErr as { code?: string }).code === '42P01') return []
    throw prErr
  }
  const profById = new Map((profiles as { id: string; full_name: string | null; avatar_url: string | null }[] | null ?? []).map((p) => [p.id, p]))

  const out: ConversationListItem[] = []
  for (const convId of ids) {
    const other = otherByConv.get(convId)
    if (!other) continue
    const p = profById.get(other)
    const { data: lastMsg, error: msgErr } = await supabase
      .from('messages')
      .select('body, created_at')
      .eq('conversation_id', convId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
    if (msgErr) throw msgErr
    out.push({
      conversationId: convId,
      otherUserId: other,
      otherName: p?.full_name ?? 'Peer',
      otherAvatar: p?.avatar_url ?? null,
      lastBody: (lastMsg as { body?: string } | null)?.body ?? null,
      lastAt: (lastMsg as { created_at?: string } | null)?.created_at ?? null,
    })
  }
  return out.sort((a, b) => (b.lastAt ?? '').localeCompare(a.lastAt ?? ''))
}

export async function listMessages(conversationId: string) {
  const supabase = requireSupabase()
  const { data, error } = await supabase
    .from('messages')
    .select('id, sender_id, body, created_at')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true })
  if (error) {
    if ((error as { code?: string }).code === '42P01') return []
    throw error
  }
  return (data ?? []) as { id: string; sender_id: string; body: string; created_at: string }[]
}

export async function sendMessage(conversationId: string, body: string) {
  const supabase = requireSupabase()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not signed in')
  const { data, error } = await supabase
    .from('messages')
    .insert({ conversation_id: conversationId, sender_id: user.id, body })
    .select('id')
    .single()
  if (error) throw error
  const peer = await getOtherPeerInConversation(conversationId, user.id)
  if (!peer) return data
  const { error: nErr } = await supabase.from('notifications').insert({
    user_id: peer,
    type: 'message',
    title: 'New message',
    body: body.slice(0, 120),
    read: false,
    link: `/messages?c=${encodeURIComponent(conversationId)}`,
  } as never)
  if (nErr && (nErr as { code?: string }).code !== '42P01') {
    // ignore if notifications table missing
  }
  return data
}

/** Remove a message you sent. */
export async function deleteMessage(messageId: string) {
  const supabase = requireSupabase()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not signed in')
  const { error } = await supabase.from('messages').delete().eq('id', messageId).eq('sender_id', user.id)
  if (error) throw error
}

async function getOtherPeerInConversation(conversationId: string, me: string) {
  const supabase = requireSupabase()
  const { data, error } = await supabase
    .from('conversation_participants')
    .select('user_id')
    .eq('conversation_id', conversationId)
  if (error) return null
  const rows = (data ?? []) as { user_id: string }[]
  const other = rows.find((r) => r.user_id !== me)
  return other?.user_id ?? null
}

export function subscribeToMessages(
  conversationId: string,
  onChange: (payload: { new?: Record<string, unknown>; old?: Record<string, unknown> }) => void,
) {
  const supabase = requireSupabase()
  const filter = `conversation_id=eq.${conversationId}`
  return supabase
    .channel(`messages-${conversationId}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'messages', filter },
      (p) => onChange(p as { new: Record<string, unknown> }),
    )
    .on(
      'postgres_changes',
      { event: 'DELETE', schema: 'public', table: 'messages', filter },
      (p) => onChange(p as { old: Record<string, unknown> }),
    )
    .subscribe()
}

export function unsubscribeChannel(channel: { unsubscribe?: () => void } | null) {
  if (!channel) return
  const supabase = requireSupabase()
  void supabase.removeChannel(channel as never)
}
