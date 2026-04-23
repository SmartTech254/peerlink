import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { Container } from '../../components/layout/Container'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Label } from '../../components/ui/Label'
import type { CommunityCategory, CommunityPostView } from '../../services/community'
import {
  addCommunityComment,
  createCommunityPost,
  deleteCommunityComment,
  deleteCommunityPost,
  listCommentsForPost,
  listCommunityFeed,
  setPostLiked,
  subscribeCommunityFeed,
  unsubscribeCommunityChannel,
} from '../../services/community'
import { clsx } from 'clsx'

const CATEGORIES: { value: CommunityCategory; label: string; hint: string }[] = [
  { value: 'general', label: 'General', hint: 'Campus talk' },
  { value: 'help', label: 'Help & ask', hint: 'Questions, tutoring' },
  { value: 'study', label: 'Study groups', hint: 'Find a group' },
  { value: 'event', label: 'Events', hint: 'Meetups & workshops' },
]

const FEED_TABS: { value: 'all' | CommunityCategory; label: string }[] = [
  { value: 'all', label: 'All' },
  ...CATEGORIES.map((c) => ({ value: c.value, label: c.label })),
]

function readErr(e: unknown, fallback: string) {
  if (e instanceof Error) return e.message
  if (e && typeof e === 'object' && 'message' in e && typeof (e as { message: string }).message === 'string') {
    return (e as { message: string }).message
  }
  return fallback
}

function formatTime(iso: string) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
}

type CommentRow = Awaited<ReturnType<typeof listCommentsForPost>>[number]

export function CommunityPage() {
  const auth = useAuth()
  const me = auth.status === 'signed_in' ? auth.user.id : ''

  const [posts, setPosts] = useState<CommunityPostView[]>([])
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState<string | null>(null)
  const [postBusy, setPostBusy] = useState(false)

  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [category, setCategory] = useState<CommunityCategory>('general')

  const [openPostId, setOpenPostId] = useState<string | null>(null)
  const [commentsByPost, setCommentsByPost] = useState<Record<string, CommentRow[]>>({})
  const [commentLoading, setCommentLoading] = useState<string | null>(null)
  const [commentText, setCommentText] = useState<Record<string, string>>({})
  const [commentBusy, setCommentBusy] = useState<string | null>(null)

  const [likeBusy, setLikeBusy] = useState<string | null>(null)
  const [deleteBusy, setDeleteBusy] = useState<string | null>(null)
  const [deleteCommentBusy, setDeleteCommentBusy] = useState<string | null>(null)

  const [feedFilter, setFeedFilter] = useState<'all' | CommunityCategory>('all')
  const [search, setSearch] = useState('')
  const refreshDebounce = useRef<ReturnType<typeof setTimeout> | null>(null)

  const load = useCallback(async () => {
    if (auth.status !== 'signed_in') {
      setPosts([])
      setLoading(false)
      return
    }
    setLoading(true)
    setErr(null)
    try {
      const list = await listCommunityFeed({
        category: feedFilter === 'all' ? undefined : feedFilter,
      })
      setPosts(list)
    } catch (e) {
      setErr(readErr(e, 'Could not load community'))
    } finally {
      setLoading(false)
    }
  }, [auth.status, feedFilter])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    setOpenPostId(null)
  }, [feedFilter])

  useEffect(() => {
    if (auth.status !== 'signed_in') return
    const onEvent = () => {
      if (refreshDebounce.current) clearTimeout(refreshDebounce.current)
      refreshDebounce.current = setTimeout(() => {
        void load()
      }, 400)
    }
    const ch = subscribeCommunityFeed(onEvent)
    return () => {
      if (refreshDebounce.current) clearTimeout(refreshDebounce.current)
      unsubscribeCommunityChannel(ch)
    }
  }, [auth.status, load])

  useEffect(() => {
    if (!openPostId) return
    let c = true
    setCommentLoading(openPostId)
    void (async () => {
      try {
        const list = await listCommentsForPost(openPostId)
        if (c) {
          setCommentsByPost((prev) => ({ ...prev, [openPostId]: list }))
        }
      } catch {
        if (c) setErr('Could not load comments')
      } finally {
        if (c) setCommentLoading(null)
      }
    })()
    return () => {
      c = false
    }
  }, [openPostId])

  async function onCreatePost(e: React.FormEvent) {
    e.preventDefault()
    if (auth.status !== 'signed_in') return
    setPostBusy(true)
    setErr(null)
    try {
      await createCommunityPost({ category, title, body })
      setTitle('')
      setBody('')
      await load()
    } catch (e) {
      setErr(readErr(e, 'Could not post'))
    } finally {
      setPostBusy(false)
    }
  }

  async function onDeletePost(id: string) {
    if (!window.confirm('Delete this post and all of its comments?')) return
    setDeleteBusy(id)
    setErr(null)
    try {
      await deleteCommunityPost(id)
      setOpenPostId((x) => (x === id ? null : x))
      await load()
    } catch (e) {
      setErr(readErr(e, 'Could not delete post'))
    } finally {
      setDeleteBusy(null)
    }
  }

  async function onToggleLike(p: CommunityPostView) {
    if (!me) return
    setLikeBusy(p.id)
    setErr(null)
    const next = !p.likedByMe
    setPosts((rows) =>
      rows.map((r) =>
        r.id === p.id
          ? {
              ...r,
              likedByMe: next,
              likeCount: Math.max(0, r.likeCount + (next ? 1 : -1)),
            }
          : r,
      ),
    )
    try {
      await setPostLiked(p.id, next)
      await load()
    } catch (e) {
      setErr(readErr(e, 'Could not update like'))
      await load()
    } finally {
      setLikeBusy(null)
    }
  }

  async function onAddComment(postId: string) {
    const t = (commentText[postId] ?? '').trim()
    if (!t) return
    setCommentBusy(postId)
    setErr(null)
    try {
      await addCommunityComment(postId, t)
      setCommentText((prev) => ({ ...prev, [postId]: '' }))
      const list = await listCommentsForPost(postId)
      setCommentsByPost((prev) => ({ ...prev, [postId]: list }))
      await load()
    } catch (e) {
      setErr(readErr(e, 'Could not add comment'))
    } finally {
      setCommentBusy(null)
    }
  }

  async function onDeleteComment(postId: string, commentId: string) {
    setDeleteCommentBusy(commentId)
    setErr(null)
    try {
      await deleteCommunityComment(commentId)
      setCommentsByPost((prev) => ({
        ...prev,
        [postId]: (prev[postId] ?? []).filter((c) => c.id !== commentId),
      }))
      await load()
    } catch (e) {
      setErr(readErr(e, 'Could not delete comment'))
    } finally {
      setDeleteCommentBusy(null)
    }
  }

  const q = search.trim().toLowerCase()
  const displayPosts = useMemo(() => {
    if (!q) return posts
    return posts.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.body.toLowerCase().includes(q) ||
        p.authorName.toLowerCase().includes(q),
    )
  }, [posts, q])

  if (auth.status === 'loading') return null
  if (auth.status !== 'signed_in') {
    return (
      <div className="min-h-[calc(100vh-76px)] bg-[#f6f7fb] py-8">
        <Container>
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">Community</h1>
            <p className="mt-1 text-sm text-slate-600">Campus forums, study groups, and help threads — sign in to read and post.</p>
          </div>
          <Card className="mt-6 max-w-lg overflow-hidden border border-slate-200/80 p-0 shadow-sm">
            <div className="bg-gradient-to-r from-brand-600 to-fuchsia-600 px-5 py-4 text-white">
              <div className="text-sm font-semibold">Join the feed</div>
              <div className="mt-1 text-xs text-white/85">You need an account to see posts, likes, and comments.</div>
            </div>
            <div className="space-y-3 p-5">
              <p className="text-sm text-slate-600">PeerLink community posts are visible to signed-in students on your campus app.</p>
              <div className="flex flex-wrap gap-2">
                <Link
                  to="/login"
                  className="inline-flex h-11 items-center justify-center rounded-xl bg-brand-600 px-4 text-sm font-semibold text-white shadow-[var(--shadow-soft)] hover:bg-brand-700"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-900 shadow-[var(--shadow-soft)] ring-1 ring-slate-200 hover:bg-slate-50"
                >
                  Create account
                </Link>
              </div>
            </div>
          </Card>
        </Container>
      </div>
    )
  }

  return (
    <div className="min-h-[calc(100vh-76px)] bg-[#f6f7fb] py-8">
      <Container>
        <div className="max-w-3xl">
          <h1 className="text-2xl font-semibold text-slate-900">Community</h1>
          <p className="mt-1 text-sm text-slate-600">
            Share with campus: questions, study groups, events, and quick wins from your skill matches.
          </p>
        </div>

        {err ? <div className="mt-4 max-w-3xl rounded-2xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{err}</div> : null}

        <div className="mt-6 grid max-w-4xl gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-start">
          <section className="min-w-0 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-800">Feed</h2>
              <p className="text-xs text-slate-500">Updates when others post, like, or comment (if realtime is enabled).</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="comm-search" className="text-xs text-slate-600">
                Search
              </Label>
              <Input
                id="comm-search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter by title, text, or author…"
                className="max-w-md"
              />
            </div>
            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Post category">
              {FEED_TABS.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  role="tab"
                  aria-selected={feedFilter === t.value}
                  onClick={() => setFeedFilter(t.value)}
                  className={clsx(
                    'rounded-full px-3 py-1.5 text-xs font-medium transition',
                    feedFilter === t.value
                      ? 'bg-brand-600 text-white shadow-sm'
                      : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50',
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
            {loading ? <p className="text-sm text-slate-500">Loading…</p> : null}
            {!loading && !displayPosts.length ? (
              <Card className="border border-slate-200/80 p-5 text-sm text-slate-600 shadow-sm">
                {posts.length > 0
                  ? 'No posts match your search. Try different words or clear the search box.'
                  : 'No posts in this category yet — be the first to share, or post from the form →'}
              </Card>
            ) : null}
            {displayPosts.map((p) => {
              const cat = CATEGORIES.find((c) => c.value === p.category)
              const mine = p.author_id === me
              return (
                <Card key={p.id} className="overflow-hidden border border-slate-200/80 p-0 shadow-sm">
                  <div className="h-0.5 bg-gradient-to-r from-brand-500 via-fuchsia-500 to-sky-500" />
                  <div className="border-b border-slate-100 bg-slate-50/80 px-4 py-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={clsx(
                          'inline-block rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ring-1',
                          p.category === 'event' && 'bg-violet-100 text-violet-800 ring-violet-200/80',
                          p.category === 'help' && 'bg-amber-100 text-amber-900 ring-amber-200/80',
                          p.category === 'study' && 'bg-sky-100 text-sky-800 ring-sky-200/80',
                          p.category === 'general' && 'bg-slate-200/80 text-slate-800 ring-slate-300/80',
                        )}
                      >
                        {cat?.label ?? p.category}
                      </span>
                      <span className="text-xs text-slate-500">{formatTime(p.created_at)}</span>
                    </div>
                    <h3 className="mt-2 text-base font-semibold text-slate-900">{p.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">{p.body}</p>
                    <p className="mt-2 text-xs text-slate-500">by {p.authorName}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-white px-4 py-2">
                    <Button
                      type="button"
                      variant="secondary"
                      className="!h-8 !px-2 !text-xs"
                      disabled={likeBusy === p.id}
                      onClick={() => void onToggleLike(p)}
                    >
                      {p.likedByMe ? '♥ Liked' : '♡ Like'} ({p.likeCount})
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      className="!h-8 !px-2 !text-xs"
                      onClick={() => setOpenPostId((id) => (id === p.id ? null : p.id))}
                    >
                      {openPostId === p.id ? 'Hide comments' : `Comments (${p.commentCount})`}
                    </Button>
                    {mine ? (
                      <button
                        type="button"
                        className="ml-auto text-xs font-medium text-red-600 hover:underline disabled:opacity-50"
                        disabled={deleteBusy === p.id}
                        onClick={() => void onDeletePost(p.id)}
                      >
                        {deleteBusy === p.id ? 'Deleting…' : 'Delete post'}
                      </button>
                    ) : null}
                  </div>
                  {openPostId === p.id ? (
                    <div className="space-y-3 bg-white px-4 py-3">
                      {commentLoading === p.id ? (
                        <p className="text-xs text-slate-500">Loading comments…</p>
                      ) : (
                        <ul className="space-y-2">
                          {(commentsByPost[p.id] ?? []).map((c) => (
                            <li key={c.id} className="rounded-xl bg-slate-50 px-3 py-2 text-sm">
                              <div className="text-slate-800">{c.body}</div>
                              <div className="mt-1 flex items-center justify-between gap-2 text-xs text-slate-500">
                                <span>
                                  {c.authorName} · {formatTime(c.created_at)}
                                </span>
                                {c.author_id === me ? (
                                  <button
                                    type="button"
                                    className="font-medium text-red-600 hover:underline"
                                    disabled={deleteCommentBusy === c.id}
                                    onClick={() => void onDeleteComment(p.id, c.id)}
                                  >
                                    {deleteCommentBusy === c.id ? '…' : 'Delete'}
                                  </button>
                                ) : null}
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                        <Label htmlFor={`c-${p.id}`} className="sr-only">
                          Comment
                        </Label>
                        <textarea
                          id={`c-${p.id}`}
                          rows={2}
                          placeholder="Write a comment…"
                          value={commentText[p.id] ?? ''}
                          onChange={(e) => setCommentText((prev) => ({ ...prev, [p.id]: e.target.value }))}
                          className="min-h-[2.75rem] w-full flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/40 sm:flex-1"
                        />
                        <Button
                          type="button"
                          className="shrink-0"
                          disabled={commentBusy === p.id}
                          onClick={() => void onAddComment(p.id)}
                        >
                          {commentBusy === p.id ? 'Sending…' : 'Reply'}
                        </Button>
                      </div>
                    </div>
                  ) : null}
                </Card>
              )
            })}
          </section>

          <Card className="h-fit overflow-hidden border border-slate-200/80 p-0 shadow-sm lg:sticky lg:top-24">
            <div className="bg-gradient-to-r from-brand-600 to-fuchsia-600 px-5 py-4 text-white">
              <div className="text-sm font-semibold">New post</div>
              <div className="mt-1 text-xs text-white/85">Visible to all signed-in students on this app.</div>
            </div>
            <form className="space-y-3 p-5" onSubmit={(e) => void onCreatePost(e)}>
              <div className="space-y-1.5">
                <div className="text-xs font-medium text-slate-700">Category</div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-1">
                  {CATEGORIES.map((c) => (
                    <label
                      key={c.value}
                      className={clsx(
                        'flex cursor-pointer items-start gap-2 rounded-xl border px-3 py-2 text-left text-xs transition',
                        category === c.value
                          ? 'border-brand-500 bg-brand-50/80 ring-1 ring-brand-200/80'
                          : 'border-slate-200 bg-white hover:border-slate-300',
                      )}
                    >
                      <input
                        type="radio"
                        name="cat"
                        className="mt-0.5"
                        checked={category === c.value}
                        onChange={() => setCategory(c.value)}
                      />
                      <span>
                        <span className="font-semibold text-slate-900">{c.label}</span>
                        <span className="block text-[10px] text-slate-500">{c.hint}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="space-y-1">
                <Label htmlFor="pt">Title</Label>
                <Input id="pt" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Anyone free for a React study hour?" maxLength={200} required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="pb">Body</Label>
                <textarea
                  id="pb"
                  className="min-h-[7rem] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm ring-slate-200 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/40"
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Details, time, place, or how others can help…"
                  maxLength={8000}
                  required
                />
              </div>
              <Button className="w-full" type="submit" disabled={postBusy}>
                {postBusy ? 'Publishing…' : 'Publish to campus'}
              </Button>
            </form>
          </Card>
        </div>
      </Container>
    </div>
  )
}
