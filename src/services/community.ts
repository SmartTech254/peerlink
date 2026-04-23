import type { RealtimeChannel } from '@supabase/supabase-js'
import { requireSupabase } from './supabaseClient'
import { fetchNameMapForIds } from './profile'

export type CommunityCategory = 'general' | 'help' | 'study' | 'event'

export type CommunityPostRow = {
  id: string
  author_id: string
  category: CommunityCategory
  title: string
  body: string
  created_at: string
}

export type CommunityCommentRow = {
  id: string
  post_id: string
  author_id: string
  body: string
  created_at: string
}

export type CommunityPostView = CommunityPostRow & {
  authorName: string
  likeCount: number
  commentCount: number
  likedByMe: boolean
}

function isMissingTable(err: { code?: string } | null) {
  return err?.code === '42P01'
}

export type ListCommunityFeedOptions = {
  /** When set, only posts in this category (server filter). */
  category?: CommunityCategory
}

export async function listCommunityFeed(options?: ListCommunityFeedOptions): Promise<CommunityPostView[]> {
  const supabase = requireSupabase()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not signed in')

  let q = supabase
    .from('community_posts')
    .select('id, author_id, category, title, body, created_at')
    .order('created_at', { ascending: false })
    .limit(50)
  if (options?.category) {
    q = q.eq('category', options.category)
  }
  const { data: posts, error } = await q
  if (error) {
    if (isMissingTable(error)) return []
    throw error
  }
  const rows = (posts ?? []) as CommunityPostRow[]
  if (!rows.length) return []

  const postIds = rows.map((p) => p.id)
  const authorIds = [...new Set(rows.map((p) => p.author_id))]

  const { data: likeRows, error: lErr } = await supabase
    .from('community_likes')
    .select('post_id, user_id')
    .in('post_id', postIds)
  if (lErr && !isMissingTable(lErr)) throw lErr

  const { data: comRows, error: cErr } = await supabase
    .from('community_comments')
    .select('post_id')
    .in('post_id', postIds)
  if (cErr && !isMissingTable(cErr)) throw cErr

  const likeCount: Record<string, number> = {}
  const myLikes = new Set<string>()
  for (const r of (likeRows ?? []) as { post_id: string; user_id: string }[]) {
    likeCount[r.post_id] = (likeCount[r.post_id] ?? 0) + 1
    if (r.user_id === user.id) myLikes.add(r.post_id)
  }

  const commentCount: Record<string, number> = {}
  for (const r of (comRows ?? []) as { post_id: string }[]) {
    commentCount[r.post_id] = (commentCount[r.post_id] ?? 0) + 1
  }

  const names = await fetchNameMapForIds(authorIds)
  return rows.map((p) => ({
    ...p,
    category: p.category as CommunityCategory,
    authorName: names[p.author_id] ?? 'Peer',
    likeCount: likeCount[p.id] ?? 0,
    commentCount: commentCount[p.id] ?? 0,
    likedByMe: myLikes.has(p.id),
  }))
}

export async function createCommunityPost(input: { category: CommunityCategory; title: string; body: string }) {
  const supabase = requireSupabase()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not signed in')
  const title = input.title.trim()
  const body = input.body.trim()
  if (!title) throw new Error('Add a title')
  if (!body) throw new Error('Add something in the post body')
  const { data, error } = await supabase
    .from('community_posts')
    .insert({
      author_id: user.id,
      category: input.category,
      title: title.slice(0, 200),
      body: body.slice(0, 8000),
    })
    .select('id')
    .single()
  if (error) throw error
  return data as { id: string }
}

export async function deleteCommunityPost(postId: string) {
  const supabase = requireSupabase()
  const { error } = await supabase.from('community_posts').delete().eq('id', postId)
  if (error) throw error
}

export async function listCommentsForPost(postId: string): Promise<(CommunityCommentRow & { authorName: string })[]> {
  const supabase = requireSupabase()
  const { data, error } = await supabase
    .from('community_comments')
    .select('id, post_id, author_id, body, created_at')
    .eq('post_id', postId)
    .order('created_at', { ascending: true })
  if (error) {
    if (isMissingTable(error)) return []
    throw error
  }
  const rows = (data ?? []) as CommunityCommentRow[]
  if (!rows.length) return []
  const ids = [...new Set(rows.map((r) => r.author_id))]
  const names = await fetchNameMapForIds(ids)
  return rows.map((r) => ({ ...r, authorName: names[r.author_id] ?? 'Peer' }))
}

export async function addCommunityComment(postId: string, body: string) {
  const supabase = requireSupabase()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not signed in')
  const t = body.trim()
  if (!t) throw new Error('Write a comment')
  const { error } = await supabase.from('community_comments').insert({
    post_id: postId,
    author_id: user.id,
    body: t.slice(0, 4000),
  })
  if (error) throw error
}

export async function deleteCommunityComment(commentId: string) {
  const supabase = requireSupabase()
  const { error } = await supabase.from('community_comments').delete().eq('id', commentId)
  if (error) throw error
}

export async function setPostLiked(postId: string, liked: boolean) {
  const supabase = requireSupabase()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not signed in')
  if (liked) {
    const { error } = await supabase.from('community_likes').insert({ post_id: postId, user_id: user.id })
    if (error) {
      const c = (error as { code?: string }).code
      if (c === '23505') return
      throw error
    }
  } else {
    const { error } = await supabase.from('community_likes').delete().eq('post_id', postId).eq('user_id', user.id)
    if (error) throw error
  }
}

/**
 * When Realtime is enabled and tables are in `supabase_realtime` publication, the feed
 * updates when anyone posts, likes, or comments.
 */
export function subscribeCommunityFeed(onEvent: () => void): RealtimeChannel {
  const supabase = requireSupabase()
  return supabase
    .channel('community-feed')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'community_posts' }, () => onEvent())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'community_likes' }, () => onEvent())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'community_comments' }, () => onEvent())
    .subscribe()
}

export function unsubscribeCommunityChannel(ch: RealtimeChannel | null) {
  if (!ch) return
  const supabase = requireSupabase()
  void supabase.removeChannel(ch)
}
