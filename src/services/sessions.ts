import { requireSupabase } from './supabaseClient'
import type { SessionRow } from '../types/peerlink'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function rowToSession(r: Record<string, unknown>): SessionRow {
  return {
    id: r.id as string,
    host_id: r.host_id as string,
    guest_id: (r.guest_id as string | null) ?? null,
    title: (r.title as string | null) ?? null,
    start_at: r.start_at as string,
    status: r.status as SessionRow['status'],
    created_at: r.created_at as string,
    is_campus_event: Boolean(r.is_campus_event),
  }
}

const SESSION_SELECT = 'id, host_id, guest_id, title, start_at, status, created_at, is_campus_event' as const

function isRsvpDuplicateError(err: { code?: string; message?: string } | null) {
  if (!err) return false
  if (err.code === '23505') return true
  const m = err.message?.toLowerCase() ?? ''
  return m.includes('duplicate key') || m.includes('unique constraint')
}

/**
 * 1:1 or peer session: you are host or guest. Campus: all public rows merged (deduped), sorted by start.
 */
export async function listMySessions() {
  const supabase = requireSupabase()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not signed in')
  const id = user.id

  const { data: mine, error: e1 } = await supabase
    .from('sessions')
    .select(SESSION_SELECT)
    .or(`host_id.eq.${id},guest_id.eq.${id}`)
    .order('start_at', { ascending: true })

  if (e1) {
    if ((e1 as { code?: string }).code === '42P01') return [] as SessionRow[]
    throw e1
  }

  const { data: campus, error: e2 } = await supabase
    .from('sessions')
    .select(SESSION_SELECT)
    .eq('is_campus_event', true)
    .order('start_at', { ascending: true })

  if (e2) {
    if ((e2 as { code?: string }).code === '42P01') {
      return (mine ?? []).map((r) => rowToSession(r as Record<string, unknown>))
    }
    throw e2
  }

  const map = new Map<string, SessionRow>()
  for (const r of [...(mine ?? []), ...(campus ?? [])]) {
    map.set((r as { id: string }).id, rowToSession(r as Record<string, unknown>))
  }
  return [...map.values()].sort(
    (a, b) => new Date(a.start_at).getTime() - new Date(b.start_at).getTime(),
  )
}

export async function createSession(input: { guestId: string; title?: string; startAt: string }) {
  const supabase = requireSupabase()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not signed in')
  const g = input.guestId.trim()
  if (!g) throw new Error('Peer id is required for a 1:1 session')
  if (!UUID_RE.test(g)) {
    throw new Error(
      'Peer id must be the full user id (UUID) from their profile or Explore — it looks like abcd-12ef-... not a name.',
    )
  }
  if (g === user.id) throw new Error('Pick a peer, not yourself')
  const { data, error } = await supabase
    .from('sessions')
    .insert({
      host_id: user.id,
      guest_id: g,
      title: input.title ?? null,
      start_at: input.startAt,
      status: 'upcoming',
      is_campus_event: false,
    })
    .select('id')
    .single()
  if (error) throw error
  return data
}

/** Open session: visible on every student’s dashboard; optional RSVP. */
export async function createCampusSession(input: { title?: string; startAt: string }) {
  const supabase = requireSupabase()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not signed in')
  const { data, error } = await supabase
    .from('sessions')
    .insert({
      host_id: user.id,
      guest_id: null,
      title: input.title?.trim() || null,
      start_at: input.startAt,
      status: 'upcoming',
      is_campus_event: true,
    })
    .select('id')
    .single()
  if (error) throw error
  return data
}

export async function fetchRsvpSnapshot(sessionIds: string[], me: string) {
  if (!sessionIds.length) return { counts: {} as Record<string, number>, going: new Set<string>() }
  const supabase = requireSupabase()
  const { data, error } = await supabase
    .from('session_rsvps')
    .select('session_id, user_id')
    .in('session_id', sessionIds)
  if (error) {
    if ((error as { code?: string }).code === '42P01') {
      return { counts: {} as Record<string, number>, going: new Set<string>() }
    }
    throw error
  }
  const counts: Record<string, number> = {}
  const going = new Set<string>()
  for (const r of (data ?? []) as { session_id: string; user_id: string }[]) {
    counts[r.session_id] = (counts[r.session_id] ?? 0) + 1
    if (r.user_id === me) going.add(r.session_id)
  }
  return { counts, going }
}

/**
 * @returns 'inserted' if a new RSVP was stored, 'already' if you were already on the list (idempotent, no error).
 */
export async function joinCampusSession(sessionId: string): Promise<'inserted' | 'already'> {
  const supabase = requireSupabase()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not signed in')
  const { error } = await supabase.from('session_rsvps').insert({ session_id: sessionId, user_id: user.id })
  if (error) {
    if (isRsvpDuplicateError(error)) return 'already'
    throw error
  }
  return 'inserted'
}

export async function leaveCampusSession(sessionId: string) {
  const supabase = requireSupabase()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not signed in')
  const { error } = await supabase.from('session_rsvps').delete().eq('session_id', sessionId).eq('user_id', user.id)
  if (error) throw error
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
