import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { createSession } from '../../services/sessions'
import { Container } from '../../components/layout/Container'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Label } from '../../components/ui/Label'

/**
 * Focused “book a session” flow. List + history stay on /sessions.
 */
export function BookSessionPage() {
  const nav = useNavigate()
  const [sp] = useSearchParams()
  const preGuest = sp.get('guest') ?? ''

  const [guestId, setGuestId] = useState(preGuest)
  const [title, setTitle] = useState('')
  const [when, setWhen] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [ok, setOk] = useState(false)

  useEffect(() => {
    setGuestId(preGuest)
  }, [preGuest])

  async function onBook(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setErr(null)
    setOk(false)
    try {
      if (!when) throw new Error('Pick a time')
      const d = new Date(when)
      if (Number.isNaN(d.getTime())) throw new Error('Invalid time')
      await createSession({ guestId: guestId.trim(), title: title.trim() || undefined, startAt: d.toISOString() })
      setOk(true)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not book')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="py-8">
      <Container className="max-w-lg">
        <p className="text-sm text-slate-500">
          <Link className="font-semibold text-brand-700 hover:underline" to="/sessions">
            ← All sessions
          </Link>
        </p>
        <div className="mt-2 text-2xl font-semibold text-slate-900">Book a session</div>
        <div className="text-sm text-slate-600">Set a time with a peer. They must already be on PeerLink.</div>

        {err ? <div className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800 ring-1 ring-red-100">{err}</div> : null}
        {ok ? (
          <div className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800 ring-1 ring-emerald-100">
            Session created.{' '}
            <Link className="font-semibold text-emerald-900 underline" to="/sessions">
              View sessions
            </Link>{' '}
            or continue booking below.
          </div>
        ) : null}

        <Card className="mt-6 p-5">
          <form className="space-y-3" onSubmit={(e) => void onBook(e)}>
            <div className="space-y-1">
              <Label htmlFor="g">Peer user id</Label>
              <Input id="g" value={guestId} onChange={(e) => setGuestId(e.target.value)} placeholder="from matches or profile" required />
            </div>
            <div className="space-y-1">
              <Label htmlFor="t">Title (optional)</Label>
              <Input id="t" value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="w">Time</Label>
              <Input id="w" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} required />
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button type="submit" disabled={busy}>
                {busy ? 'Saving…' : 'Create session'}
              </Button>
              <Button type="button" variant="secondary" onClick={() => nav('/sessions')}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      </Container>
    </div>
  )
}
