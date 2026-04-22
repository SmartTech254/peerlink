import { requireSupabase } from './supabaseClient'

export async function submitFeedback(input: { toUserId: string; sessionId?: string; rating: number; comment: string }) {
  const supabase = requireSupabase()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not signed in')
  if (input.rating < 1 || input.rating > 5) throw new Error('Invalid rating')
  const { data, error } = await supabase
    .from('feedback')
    .insert({
      to_user_id: input.toUserId,
      from_user_id: user.id,
      session_id: input.sessionId ?? null,
      rating: input.rating,
      comment: input.comment.trim() || null,
    })
    .select('id')
    .single()
  if (error) {
    if ((error as { code?: string }).code === '42P01') return null
    throw error
  }
  return data
}

export async function averageRatingForUser(userId: string) {
  const supabase = requireSupabase()
  const { data, error } = await supabase.from('feedback').select('rating').eq('to_user_id', userId)
  if (error) {
    if ((error as { code?: string }).code === '42P01') return { avg: 0, count: 0 }
    throw error
  }
  const rows = (data ?? []) as { rating: number }[]
  if (!rows.length) return { avg: 0, count: 0 }
  const sum = rows.reduce((a, b) => a + b.rating, 0)
  return { avg: sum / rows.length, count: rows.length }
}

export type FeedbackListItem = {
  id: string
  from_user_id: string
  rating: number
  comment: string | null
  created_at: string
}

export async function listRecentFeedbackForUser(userId: string, limit = 8) {
  const supabase = requireSupabase()
  const { data, error } = await supabase
    .from('feedback')
    .select('id, from_user_id, rating, comment, created_at')
    .eq('to_user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit)
  if (error) {
    if ((error as { code?: string }).code === '42P01') return [] as FeedbackListItem[]
    throw error
  }
  return (data ?? []) as FeedbackListItem[]
}
