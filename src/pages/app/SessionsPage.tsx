import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { createSession, listMySessions, resolveName } from '../../services/sessions'
import type { SessionRow } from '../../types/peerlink'
import { Container } from '../../components/layout/Container'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Label } from '../../components/ui/Label'

function splitSessions(rows: SessionRow[]) {
  const now = Date.now()
  const upcoming: SessionRow[] = []
  const past: SessionRow[] = []
  for (const r of rows) {
    const t = new Date(r.start_at).getTime()
    if (r.status === 'upcoming' && t >= now) upcoming.push(r)
    else past.push(r)
  }
  return { upcoming, past }
}

export function SessionsPage() {
  const auth = useAuth()
  const [sp] = useSearchParams()
  const preGuest = sp.get('guest') ?? ''
  const me = auth.status === 'signed_in' ? auth.user.id : ''

  const [rows, setRows] = useState<SessionRow[]>([])
  const [names, setNames] = useState<Record<string, string>>({})
  const [err, setErr] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const [guestId, setGuestId] = useState(preGuest)
  const [title, setTitle] = useState('')
  const [when, setWhen] = useState('')
  const [busy, setBusy] = useState(false)

  async function refresh() {
    setLoading(true)
    try {
      const list = await listMySessions()
      setRows(list)
      const otherIds = [...new Set(list.map((r) => (r.host_id === me ? r.guest_id : r.host_id)))]
      const m: Record<string, string> = { ...names }
      for (const id of otherIds) {
        if (!m[id]) m[id] = await resolveName(id)
      }
      setNames(m)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not load sessions')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void refresh()
  }, [me]) // eslint-disable-line react-hooks/exhaustive-deps

  const { upcoming, past } = splitSessions(rows)

  async function onBook(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setErr(null)
    try {
      if (!when) throw new Error('Pick a time')
      const d = new Date(when)
      if (Number.isNaN(d.getTime())) throw new Error('Invalid time')
      await createSession({ guestId: guestId.trim(), title: title.trim() || undefined, startAt: d.toISOString() })
      setTitle('')
      setWhen('')
      await refresh()
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not book')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="py-8">
      <Container>
        <div>
          <div className="text-2xl font-semibold text-slate-900">Sessions</div>
          <div className="text-sm text-slate-600">
            Upcoming and past, stored in `sessions`.{' '}
            <Link to="/sessions/book" className="font-semibold text-brand-700 hover:underline">
              Open book-only view
            </Link>
          </div>
        </div>

        {err ? <div className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800 ring-1 ring-red-100">{err}</div> : null}

        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <Card className="p-5">
            <div className="text-sm font-semibold text-slate-900">Book a session</div>
            <form className="mt-3 space-y-3" onSubmit={(e) => void onBook(e)}>
              <div className="space-y-1">
                <Label htmlFor="g">Peer user id</Label>
                <Input id="g" value={guestId} onChange={(e) => setGuestId(e.target.value)} placeholder="copy from matches / profile" required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="t">Title (optional)</Label>
                <Input id="t" value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="w">Time</Label>
                <Input id="w" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} required />
              </div>
              <Button className="w-full" type="submit" disabled={busy}>
                {busy ? 'Saving…' : 'Save session'}
              </Button>
            </form>
          </Card>

          <Card className="p-5">
            <div className="text-sm font-semibold text-slate-900">Upcoming</div>
            {loading ? <div className="mt-2 text-sm text-slate-600">Loading…</div> : null}
            <div className="mt-2 space-y-2">
              {upcoming.map((s) => {
                const other = s.host_id === me ? s.guest_id : s.host_id
                return (
                  <div key={s.id} className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
                    <div className="text-sm font-semibold text-slate-900">{s.title || 'Session'}</div>
                    <div className="mt-1 text-xs text-slate-600">
                      {names[other] ?? 'Peer'} · {new Date(s.start_at).toLocaleString()}
                    </div>
                    <div className="mt-1 text-xs text-slate-500">Status: {s.status}</div>
                  </div>
                )
              })}
            </div>
            {!loading && !upcoming.length ? <div className="mt-2 text-sm text-slate-600">No upcoming sessions.</div> : null}
          </Card>
        </div>

        <Card className="mt-4 p-5">
          <div className="text-sm font-semibold text-slate-900">Past / completed</div>
          <div className="mt-2 space-y-2">
            {past.map((s) => {
              const other = s.host_id === me ? s.guest_id : s.host_id
              return (
                <div key={s.id} className="rounded-xl bg-white p-3 ring-1 ring-slate-200">
                  <div className="text-sm font-semibold text-slate-900">{s.title || 'Session'}</div>
                  <div className="mt-1 text-xs text-slate-600">
                    {names[other] ?? 'Peer'} · {new Date(s.start_at).toLocaleString()} · {s.status}
                  </div>
                </div>
              )
            })}
          </div>
          {!loading && !past.length ? <div className="mt-2 text-sm text-slate-600">No past sessions yet.</div> : null}
        </Card>
      </Container>
    </div>
  )
}
