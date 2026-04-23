import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { averageRatingForUser, listRecentFeedbackForUser } from '../../services/feedback'
import { fetchNameMapForIds, fetchProfileRow, fetchUserSkills } from '../../services/profile'
import { getOrCreateConversation } from '../../services/messages'
import { Container } from '../../components/layout/Container'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { StarRating } from '../../components/ui/StarRating'
import { starSummary } from '../../lib/starSummary'

export function UserPublicPage() {
  const { id } = useParams()
  const nav = useNavigate()
  const [err, setErr] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [name, setName] = useState('Peer')
  const [email, setEmail] = useState<string | null>(null)
  const [bio, setBio] = useState('—')
  const [teach, setTeach] = useState<string[]>([])
  const [learn, setLearn] = useState<string[]>([])
  const [avatar, setAvatar] = useState<string | null>(null)
  const [rating, setRating] = useState<{ avg: number; count: number }>({ avg: 0, count: 0 })
  const [reviews, setReviews] = useState<
    { id: string; fromName: string; rating: number; comment: string | null; created_at: string }[]
  >([])
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!id) return
    let c = true
    setLoading(true)
    void (async () => {
      try {
        const p = await fetchProfileRow(id)
        if (c) {
          setName(p?.full_name ?? 'Peer')
          setEmail(p?.email ?? null)
          setBio(p?.bio || '—')
          setAvatar(p?.avatar_url ?? null)
        }
        const s = await fetchUserSkills(id)
        if (c) {
          setTeach(s.teach)
          setLearn(s.learn)
        }
        if (c) setRating(await averageRatingForUser(id))

        const raw = await listRecentFeedbackForUser(id, 6)
        const fromIds = raw.map((r) => r.from_user_id)
        const nmap = await fetchNameMapForIds(fromIds)
        if (c) {
          setReviews(
            raw.map((r) => ({
              id: r.id,
              fromName: nmap[r.from_user_id] ?? 'Peer',
              rating: r.rating,
              comment: r.comment,
              created_at: r.created_at,
            })),
          )
        }
      } catch (e) {
        if (c) setErr(e instanceof Error ? e.message : 'Could not load user')
      } finally {
        if (c) setLoading(false)
      }
    })()
    return () => {
      c = false
    }
  }, [id])

  async function onMessage() {
    if (!id) return
    setBusy(true)
    try {
      const conv = await getOrCreateConversation(id)
      nav(`/messages?c=${encodeURIComponent(conv)}`)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not open chat')
    } finally {
      setBusy(false)
    }
  }

  if (!id) {
    return (
      <div className="py-8">
        <Container>Missing id</Container>
      </div>
    )
  }

  return (
    <div className="min-w-0 bg-[#f6f7fb]">
      <Container>
        <div className="text-sm text-slate-500">
          <Link className="font-semibold text-brand-700 hover:underline" to="/matches">
            ← Back to matches
          </Link>
        </div>

        {err ? <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{err}</div> : null}
        {loading ? <div className="mt-4 text-sm text-slate-600">Loading…</div> : null}

        <Card className="mt-4 border border-slate-200/80 p-0 shadow-sm">
          <div className="bg-gradient-to-br from-slate-900 via-[#1a1035] to-brand-900 px-5 py-6 text-white sm:px-8">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-stretch lg:justify-between">
              <div className="flex min-w-0 flex-1 items-start gap-4">
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-white/15 bg-white/10 ring-1 ring-white/20">
                  {avatar ? <img src={avatar} alt="" className="h-full w-full object-cover" /> : null}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-lg font-semibold leading-tight">{name}</div>
                  {email ? <div className="mt-1 text-sm text-white/70">{email}</div> : null}
                  <div className="mt-3 text-sm leading-relaxed text-white/90">{bio}</div>
                  <div className="mt-5 w-full max-w-md rounded-2xl border border-white/15 bg-white/[0.08] px-4 py-3.5 ring-1 ring-white/5">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-white/50">Peer rating</div>
                    <div className="mt-2 space-y-2">
                      <div className="flex items-center">
                        <StarRating
                          value={rating.avg}
                          readOnly
                          size="md"
                          forDarkBackground
                          className="!gap-1"
                        />
                      </div>
                      <p className="text-sm leading-snug text-white/90">{starSummary(rating.avg, rating.count)}</p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-stretch lg:w-auto lg:min-w-[10rem] lg:shrink-0">
                <Button type="button" onClick={() => void onMessage()} disabled={busy} className="w-full min-w-0 sm:min-w-[8rem]">
                  {busy ? 'Opening…' : 'Message'}
                </Button>
                <Link to={`/feedback?to=${encodeURIComponent(id)}`} className="w-full min-w-0 sm:min-w-[8rem]">
                  <Button type="button" variant="secondary" className="w-full border-white/20 bg-white/10 text-white hover:bg-white/20">
                    Leave feedback
                  </Button>
                </Link>
              </div>
            </div>
          </div>

          <div className="p-5 sm:p-6">
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <div className="text-sm font-semibold text-slate-900">Can teach</div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {teach.length ? (
                    teach.map((s) => (
                      <span key={s} className="rounded-full border border-slate-200/80 bg-white px-3 py-1 text-sm text-slate-800 shadow-sm">
                        {s}
                      </span>
                    ))
                  ) : (
                    <span className="text-sm text-slate-500">—</span>
                  )}
                </div>
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-900">Wants to learn</div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {learn.length ? (
                    learn.map((s) => (
                      <span key={s} className="rounded-full border border-brand-100 bg-brand-50/90 px-3 py-1 text-sm text-brand-900">
                        {s}
                      </span>
                    ))
                  ) : (
                    <span className="text-sm text-slate-500">—</span>
                  )}
                </div>
              </div>
            </div>

            {reviews.length > 0 ? (
              <div className="mt-8 border-t border-slate-200 pt-6">
                <div className="text-sm font-semibold text-slate-900">Recent reviews</div>
                <p className="mt-1 text-xs text-slate-500">Visible to other signed-in students on campus.</p>
                <ul className="mt-4 space-y-3">
                  {reviews.map((r) => (
                    <li key={r.id} className="rounded-2xl border border-slate-200/80 bg-slate-50/80 px-4 py-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-medium text-slate-900">{r.fromName}</span>
                        <div className="flex items-center gap-2">
                          <StarRating value={r.rating} readOnly size="sm" />
                          <time className="text-xs text-slate-500" dateTime={r.created_at}>
                            {new Date(r.created_at).toLocaleDateString()}
                          </time>
                        </div>
                      </div>
                      {r.comment ? <p className="mt-2 text-sm text-slate-700">&ldquo;{r.comment}&rdquo;</p> : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </Card>
      </Container>
    </div>
  )
}
