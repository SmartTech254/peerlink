import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { submitFeedback } from '../../services/feedback'
import { fetchProfileRow } from '../../services/profile'
import { Container } from '../../components/layout/Container'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Label } from '../../components/ui/Label'
import { StarRating } from '../../components/ui/StarRating'

export function FeedbackPage() {
  const [sp] = useSearchParams()
  const to = sp.get('to') ?? ''
  const session = sp.get('session') ?? ''

  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [ok, setOk] = useState(false)
  const [busy, setBusy] = useState(false)
  const [peerName, setPeerName] = useState<string | null>(null)
  const [peerLoading, setPeerLoading] = useState(false)

  useEffect(() => {
    if (!to) {
      setPeerName(null)
      return
    }
    let c = true
    setPeerLoading(true)
    fetchProfileRow(to)
      .then((row) => {
        if (!c) return
        const name = row?.full_name?.trim() || row?.email?.trim() || null
        setPeerName(name)
      })
      .catch(() => {
        if (c) setPeerName(null)
      })
      .finally(() => {
        if (c) setPeerLoading(false)
      })
    return () => {
      c = false
    }
  }, [to])

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!to) {
      setErr('Add ?to= with a user id (open “Leave feedback” from a profile).')
      return
    }
    setBusy(true)
    setErr(null)
    try {
      await submitFeedback({ toUserId: to, sessionId: session || undefined, rating, comment })
      setOk(true)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not save')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-[calc(100vh-76px)] bg-[#f6f7fb] py-8">
      <Container>
        <div>
          <div className="text-2xl font-semibold text-slate-900">Leave feedback</div>
          {to ? (
            <p className="mt-1 text-sm text-slate-600">
              {peerLoading ? (
                <span className="text-slate-500">Loading…</span>
              ) : (
                <>
                  You’re rating{' '}
                  <span className="font-semibold text-slate-900">{peerName ?? 'this peer'}</span>. They’ll see the average rating on
                  their profile.
                </>
              )}
            </p>
          ) : (
            <p className="mt-1 text-sm text-slate-600">
              Rate someone after a study session. Open <strong>Leave feedback</strong> from their profile or your matches so we know
              who you mean.
            </p>
          )}
        </div>

        <Card className="mt-6 max-w-lg overflow-hidden border border-slate-200/80 p-0 shadow-sm">
          <div className="bg-gradient-to-r from-brand-600 to-fuchsia-600 px-5 py-4 text-white">
            <div className="text-sm font-semibold">
              {!to
                ? 'How was the session?'
                : peerLoading
                  ? 'How was the session?'
                  : peerName
                    ? `How was your session with ${peerName}?`
                    : 'How was your session with this peer?'}
            </div>
            <div className="mt-1 text-xs text-white/85">Tap a star: 1 = poor · 5 = excellent</div>
          </div>

          {ok ? (
            <div className="p-5">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/90 px-4 py-3 text-sm text-emerald-900">
                Thanks — your feedback is saved. It helps the campus community stay trustworthy.
              </div>
              <div className="mt-4">
                <Link to="/matches" className="text-sm font-semibold text-brand-700 hover:underline">
                  ← Back to matches
                </Link>
              </div>
            </div>
          ) : (
            <form className="space-y-4 p-5" onSubmit={(e) => void onSubmit(e)}>
              <div className="space-y-2">
                <div className="text-sm font-medium text-slate-800">Star rating</div>
                <StarRating value={rating} onChange={setRating} size="lg" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="c">Comment (optional)</Label>
                <Input
                  id="c"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="What went well? Anything to improve?"
                />
              </div>
              {to && session ? (
                <p className="text-xs text-slate-500">
                  Session reference: <code className="rounded bg-slate-100 px-1 py-0.5">{session}</code>
                </p>
              ) : null}
              {!to ? (
                <p className="text-sm text-amber-900">
                  Add <code className="rounded bg-amber-100 px-1">?to=…</code> in the address bar, or go to a peer’s profile and
                  use <span className="font-medium">Leave feedback</span>.{' '}
                  <Link to="/matches" className="font-semibold text-brand-700 hover:underline">
                    Browse matches
                  </Link>
                </p>
              ) : null}
              {err ? <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{err}</div> : null}
              <Button className="w-full" type="submit" disabled={busy || !to}>
                {busy ? 'Submitting…' : 'Submit feedback'}
              </Button>
            </form>
          )}
        </Card>
      </Container>
    </div>
  )
}
