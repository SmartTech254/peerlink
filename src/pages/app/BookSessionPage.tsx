import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { createCampusSession, createSession } from '../../services/sessions'
import { SessionDateTimeFields } from '../../components/sessions/SessionDateTimeFields'
import { Container } from '../../components/layout/Container'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Label } from '../../components/ui/Label'

function readErr(e: unknown, fallback: string) {
  if (e instanceof Error) return e.message
  if (e && typeof e === 'object' && 'message' in e && typeof (e as { message: string }).message === 'string') {
    return (e as { message: string }).message
  }
  return fallback
}

/**
 * “Book a session” flow. List + history stay on /sessions.
 */
export function BookSessionPage() {
  const nav = useNavigate()
  const location = useLocation()
  const [sp] = useSearchParams()
  const preGuest = sp.get('guest') ?? ''

  const [kind, setKind] = useState<'1:1' | 'campus'>(preGuest ? '1:1' : 'campus')
  const [guestId, setGuestId] = useState(preGuest)
  const [title, setTitle] = useState('')
  const [when, setWhen] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [ok, setOk] = useState(false)

  useEffect(() => {
    setGuestId(preGuest)
  }, [preGuest])

  useEffect(() => {
    const st = (location.state as { defaultKind?: '1:1' | 'campus' } | null)?.defaultKind
    if (st === '1:1' || st === 'campus') setKind(st)
  }, [location.state])

  async function onBook(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setErr(null)
    setOk(false)
    try {
      if (!when) throw new Error('Pick a date and time')
      if (new Date(when).getTime() < Date.now() - 60_000) {
        throw new Error('Start time should be in the future')
      }
      if (kind === 'campus') {
        await createCampusSession({ title: title.trim() || undefined, startAt: when })
      } else {
        if (!guestId.trim()) throw new Error('Add your peer’s user id, or post an open campus event instead')
        await createSession({ guestId: guestId.trim(), title: title.trim() || undefined, startAt: when })
      }
      setOk(true)
    } catch (e) {
      setErr(readErr(e, 'Could not book'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="py-8">
      <Container className="mx-auto max-w-lg">
        <p className="text-sm text-slate-500">
          <Link className="font-semibold text-brand-700 hover:underline" to="/sessions">
            ← All sessions
          </Link>
        </p>
        <div className="mt-2 text-2xl font-semibold text-slate-900">Book a session</div>
        <div className="text-sm text-slate-600">
          Choose a 1:1 with one peer, or a campus event everyone can see on their dashboard and join.
        </div>

        {err ? <div className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800 ring-1 ring-red-100">{err}</div> : null}
        {ok ? (
          <div className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800 ring-1 ring-emerald-100">
            Session created.{' '}
            <Link className="font-semibold text-emerald-900 underline" to="/sessions">
              View sessions
            </Link>{' '}
            or continue below.
          </div>
        ) : null}

        <Card className="mt-6 p-5">
          <form className="space-y-4" onSubmit={(e) => void onBook(e)}>
            <div className="space-y-2">
              <div className="text-sm font-medium text-slate-800">Session type</div>
              <div className="flex flex-col gap-2 sm:flex-row sm:gap-4">
                <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-800">
                  <input
                    type="radio"
                    name="k"
                    checked={kind === '1:1'}
                    onChange={() => setKind('1:1')}
                    className="h-4 w-4 text-brand-600"
                  />
                  1:1 with a peer
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-800">
                  <input
                    type="radio"
                    name="k"
                    checked={kind === 'campus'}
                    onChange={() => setKind('campus')}
                    className="h-4 w-4 text-brand-600"
                  />
                  Open campus (all students)
                </label>
              </div>
            </div>

            {kind === '1:1' ? (
              <div className="space-y-1">
                <Label htmlFor="g">Peer user id (UUID)</Label>
                <Input
                  id="g"
                  value={guestId}
                  onChange={(e) => setGuestId(e.target.value)}
                  placeholder="from their profile, Explore, or a match"
                  required
                />
                <p className="text-xs text-slate-500">Must be a full id like 8a3b2c1d-…, not a name.</p>
              </div>
            ) : null}

            <div className="space-y-1">
              <Label htmlFor="t">{kind === 'campus' ? 'Title' : 'Title (optional)'}</Label>
              <Input
                id="t"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={kind === 'campus' ? 'e.g. React help · Library room 2' : 'optional'}
                required={kind === 'campus'}
              />
            </div>

            <SessionDateTimeFields id="book-when" valueIso={when} onChangeIso={setWhen} required />

            <div className="flex flex-wrap gap-2 pt-1">
              <Button type="submit" disabled={busy}>
                {busy ? 'Saving…' : kind === 'campus' ? 'Post campus event' : 'Create 1:1 session'}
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
