import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import {
  createCampusSession,
  createSession,
  fetchRsvpSnapshot,
  joinCampusSession,
  leaveCampusSession,
  listMySessions,
  resolveName,
} from '../../services/sessions'
import type { SessionRow } from '../../types/peerlink'
import { SessionDateTimeFields } from '../../components/sessions/SessionDateTimeFields'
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

function readErr(e: unknown, fallback: string) {
  if (e instanceof Error) return e.message
  if (e && typeof e === 'object' && 'message' in e && typeof (e as { message: string }).message === 'string') {
    return (e as { message: string }).message
  }
  return fallback
}

function labelFor(s: SessionRow, me: string, names: Record<string, string>) {
  if (s.is_campus_event) {
    return names[s.host_id] ? `${names[s.host_id]} (host)` : 'Open campus'
  }
  const other = s.host_id === me ? s.guest_id! : s.host_id
  return names[other] ?? 'Peer'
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
  const [rsvpCount, setRsvpCount] = useState<Record<string, number>>({})
  const [rsvpMe, setRsvpMe] = useState<Record<string, boolean>>({})
  const [rsvpBusy, setRsvpBusy] = useState<string | null>(null)
  const rsvpInFlight = useRef<Set<string>>(new Set())

  const [kind, setKind] = useState<'1:1' | 'campus'>(preGuest ? '1:1' : 'campus')
  const [guestId, setGuestId] = useState(preGuest)
  const [title, setTitle] = useState('')
  const [when, setWhen] = useState('')
  const [busy, setBusy] = useState(false)

  async function refresh() {
    setLoading(true)
    try {
      const list = await listMySessions()
      setRows(list)
      const otherIds = [
        ...new Set(
          list.map((r) => {
            if (r.is_campus_event) return r.host_id
            return r.host_id === me ? r.guest_id! : r.host_id
          }),
        ),
      ]
      const m: Record<string, string> = { ...names }
      for (const id of otherIds) {
        if (!m[id]) m[id] = await resolveName(id)
      }
      setNames(m)

      const now = Date.now()
      const campusUpcoming = list.filter(
        (s) => s.is_campus_event && s.status === 'upcoming' && new Date(s.start_at).getTime() >= now,
      )
      const { counts, going } = await fetchRsvpSnapshot(
        campusUpcoming.map((s) => s.id),
        me,
      )
      setRsvpCount(counts)
      const g: Record<string, boolean> = {}
      for (const id of going) g[id] = true
      setRsvpMe(g)
    } catch (e) {
      setErr(readErr(e, 'Could not load sessions'))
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
      if (!when) throw new Error('Pick a date and time')
      if (new Date(when).getTime() < Date.now() - 60_000) {
        throw new Error('Start time should be in the future')
      }
      if (kind === 'campus') {
        if (!title.trim()) throw new Error('Add a title for your campus event')
        await createCampusSession({ title: title.trim(), startAt: when })
      } else {
        if (!guestId.trim()) throw new Error('Add your peer’s user id, or choose an open campus event')
        await createSession({ guestId: guestId.trim(), title: title.trim() || undefined, startAt: when })
      }
      setTitle('')
      setWhen('')
      await refresh()
    } catch (e) {
      setErr(readErr(e, 'Could not book'))
    } finally {
      setBusy(false)
    }
  }

  async function onToggleRsvp(sessionId: string, isGoing: boolean) {
    if (rsvpInFlight.current.has(sessionId)) return
    if (!isGoing && rsvpMe[sessionId]) return
    if (isGoing && !rsvpMe[sessionId]) return
    rsvpInFlight.current.add(sessionId)
    setRsvpBusy(sessionId)
    setErr(null)
    try {
      if (isGoing) {
        await leaveCampusSession(sessionId)
        setRsvpMe((p) => ({ ...p, [sessionId]: false }))
        setRsvpCount((c) => {
          const next = (c[sessionId] ?? 1) - 1
          return { ...c, [sessionId]: Math.max(0, next) }
        })
      } else {
        const result = await joinCampusSession(sessionId)
        setRsvpMe((p) => ({ ...p, [sessionId]: true }))
        if (result === 'inserted') {
          setRsvpCount((c) => ({ ...c, [sessionId]: (c[sessionId] ?? 0) + 1 }))
        }
      }
      await refresh()
    } catch (e) {
      setErr(readErr(e, 'Could not update RSVP'))
    } finally {
      rsvpInFlight.current.delete(sessionId)
      setRsvpBusy(null)
    }
  }

  return (
    <div className="py-8">
      <Container>
        <div>
          <div className="text-2xl font-semibold text-slate-900">Sessions</div>
          <div className="text-sm text-slate-600">
            1:1 and open campus events. Open events show on every student’s dashboard.{' '}
            <Link to="/sessions/book" className="font-semibold text-brand-700 hover:underline">
              Book-only view
            </Link>
          </div>
        </div>

        {err ? <div className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800 ring-1 ring-red-100">{err}</div> : null}

        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <Card className="p-5">
            <div className="text-sm font-semibold text-slate-900">Create a session</div>
            <p className="mt-1 text-xs text-slate-500">Use date + 12h time (AM/PM) below — clearer than a single time box.</p>
            <form className="mt-3 space-y-3" onSubmit={(e) => void onBook(e)}>
              <div className="space-y-2">
                <div className="text-xs font-medium text-slate-700">Type</div>
                <div className="flex flex-col gap-2 sm:flex-row sm:gap-4">
                  <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-800">
                    <input
                      type="radio"
                      name="sk"
                      checked={kind === '1:1'}
                      onChange={() => setKind('1:1')}
                      className="h-4 w-4"
                    />
                    1:1
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-800">
                    <input
                      type="radio"
                      name="sk"
                      checked={kind === 'campus'}
                      onChange={() => setKind('campus')}
                      className="h-4 w-4"
                    />
                    Campus (everyone)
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
                    placeholder="from matches / profile"
                    required
                  />
                </div>
              ) : null}
              <div className="space-y-1">
                <Label htmlFor="t">{kind === 'campus' ? 'Title' : 'Title (optional)'}</Label>
                <Input
                  id="t"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={kind === 'campus' ? 'e.g. Git workshop · online' : 'optional'}
                  required={kind === 'campus'}
                />
              </div>
              <SessionDateTimeFields id="inline-when" valueIso={when} onChangeIso={setWhen} required />
              <Button className="w-full" type="submit" disabled={busy}>
                {busy ? 'Saving…' : kind === 'campus' ? 'Post open event' : 'Save 1:1 session'}
              </Button>
            </form>
          </Card>

          <Card className="p-5">
            <div className="text-sm font-semibold text-slate-900">Upcoming</div>
            {loading ? <div className="mt-2 text-sm text-slate-600">Loading…</div> : null}
            <div className="mt-2 space-y-2">
              {upcoming.map((s) => {
                const nGoing = rsvpCount[s.id] ?? 0
                return (
                  <div key={s.id} className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
                    <div className="text-sm font-semibold text-slate-900">
                      {s.is_campus_event && (
                        <span className="mr-1.5 inline-block rounded-md bg-sky-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-sky-800 ring-1 ring-sky-200/80">
                          Campus
                        </span>
                      )}
                      {s.title || (s.is_campus_event ? 'Open session' : 'Session')}
                    </div>
                    <div className="mt-1 text-xs text-slate-600">
                      {labelFor(s, me, names)} · {new Date(s.start_at).toLocaleString()}
                    </div>
                    {s.is_campus_event ? (
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span className="text-xs text-slate-500">{nGoing} going</span>
                        {rsvpMe[s.id] && s.host_id !== me ? (
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-emerald-800 ring-1 ring-emerald-200/80">
                            You’re in
                          </span>
                        ) : null}
                        {s.host_id !== me && s.status === 'upcoming' ? (
                          <Button
                            type="button"
                            variant="secondary"
                            className="!py-1 !text-xs"
                            disabled={rsvpBusy === s.id}
                            onClick={() => void onToggleRsvp(s.id, rsvpMe[s.id] ?? false)}
                          >
                            {rsvpMe[s.id] ? 'Leave' : 'I’m interested'}
                          </Button>
                        ) : s.is_campus_event && s.host_id === me ? (
                          <span className="text-xs text-slate-500">You’re hosting</span>
                        ) : null}
                      </div>
                    ) : (
                      <div className="mt-1 text-xs text-slate-500">Status: {s.status}</div>
                    )}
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
              return (
                <div key={s.id} className="rounded-xl bg-white p-3 ring-1 ring-slate-200">
                  <div className="text-sm font-semibold text-slate-900">
                    {s.is_campus_event && <span className="mr-1 text-[10px] font-bold uppercase text-slate-500">Campus</span>}
                    {s.title || (s.is_campus_event ? 'Open session' : 'Session')}
                  </div>
                  <div className="mt-1 text-xs text-slate-600">
                    {labelFor(s, me, names)} · {new Date(s.start_at).toLocaleString()} · {s.status}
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
