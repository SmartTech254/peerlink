import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Container } from '../components/layout/Container'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { useAuth } from '../hooks/useAuth'
import { fetchMyMatches } from '../services/matches'
import { listMySessions, resolveName } from '../services/sessions'
import type { MatchRow, SessionRow } from '../types/peerlink'

function splitUpcoming(sessions: SessionRow[]) {
  const now = Date.now()
  const upcoming = sessions
    .filter((s) => s.status === 'upcoming' && new Date(s.start_at).getTime() >= now)
    .sort((a, b) => new Date(a.start_at).getTime() - new Date(b.start_at).getTime())
  return { upcoming }
}

export function DashboardPage() {
  const auth = useAuth()
  const [matches, setMatches] = useState<MatchRow[]>([])
  const [sessions, setSessions] = useState<SessionRow[]>([])
  const [names, setNames] = useState<Record<string, string>>({})
  const [loadErr, setLoadErr] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const me = auth.status === 'signed_in' ? auth.user.id : ''
  const teachSkills: string[] = auth.status === 'signed_in' ? (auth.user.user_metadata?.teach_skills ?? []) : []
  const learnSkills: string[] = auth.status === 'signed_in' ? (auth.user.user_metadata?.learn_skills ?? []) : []

  useEffect(() => {
    if (auth.status !== 'signed_in' || !me) return
    let c = true
    setLoading(true)
    void (async () => {
      try {
        const [m, s] = await Promise.all([fetchMyMatches(), listMySessions()])
        if (!c) return
        setMatches(m)
        setSessions(s)
        const { upcoming } = splitUpcoming(s)
        const ids = upcoming.slice(0, 3).map((r) => (r.host_id === me ? r.guest_id : r.host_id))
        const n: Record<string, string> = {}
        for (const id of ids) {
          n[id] = await resolveName(id)
        }
        if (c) setNames(n)
        setLoadErr(null)
      } catch (e) {
        if (c) setLoadErr(e instanceof Error ? e.message : 'Could not load dashboard data')
      } finally {
        if (c) setLoading(false)
      }
    })()
    return () => {
      c = false
    }
  }, [auth.status, me])

  if (auth.status === 'loading') return null
  if (auth.status === 'signed_out') return <Navigate to="/login" replace />

  const onboarded = Boolean(auth.user.user_metadata?.onboarded)
  if (!onboarded) return <Navigate to="/onboarding" replace />

  const { upcoming } = splitUpcoming(sessions)
  const previewMatches = matches.slice(0, 3)
  const sessionPreview = upcoming.slice(0, 3)

  function nameFor(s: SessionRow) {
    const other = s.host_id === me ? s.guest_id : s.host_id
    return names[other] ?? 'Peer'
  }

  return (
    <div className="min-h-[calc(100vh-76px)] bg-[#f6f7fb] py-10">
      <Container>
        <div className="flex flex-col gap-2">
          <div className="text-2xl font-semibold tracking-tight text-slate-900">Dashboard</div>
          <p className="text-sm text-slate-600">
            Welcome back,{' '}
            <span className="font-semibold text-slate-800">
              {auth.user.user_metadata?.full_name ?? auth.user.email}
            </span>
            . Here’s what’s happening on PeerLink.
          </p>
        </div>

        {loadErr ? (
          <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            {loadErr}
          </div>
        ) : null}

        <div className="mt-8 grid gap-4 lg:grid-cols-3">
          <Card className="border border-slate-200/80 p-5 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-semibold text-slate-900">Suggested matches</div>
              <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-800 ring-1 ring-brand-100">
                {loading ? '…' : matches.length}
              </span>
            </div>
            <p className="mt-2 text-sm text-slate-600">Peers whose teach / learn skills complement yours.</p>
            <ul className="mt-4 space-y-2">
              {loading ? (
                <li className="text-sm text-slate-500">Loading…</li>
              ) : previewMatches.length ? (
                previewMatches.map((m) => (
                  <li key={m.matched_user_id} className="flex items-center justify-between gap-2 text-sm">
                    <span className="truncate font-medium text-slate-800">{m.full_name ?? 'Peer'}</span>
                    <span className="shrink-0 text-xs text-slate-500">{m.teach?.[0] ?? m.learn?.[0] ?? 'Match'}</span>
                  </li>
                ))
              ) : (
                <li className="text-sm text-slate-500">No matches yet — add more skills in Explore.</li>
              )}
            </ul>
            <div className="mt-4">
              <Link to="/matches">
                <Button className="w-full" variant="secondary">
                  View all matches
                </Button>
              </Link>
            </div>
          </Card>

          <Card className="border border-slate-200/80 p-5 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-semibold text-slate-900">Upcoming sessions</div>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 ring-1 ring-slate-200">
                {loading ? '…' : upcoming.length}
              </span>
            </div>
            <p className="mt-2 text-sm text-slate-600">Your next meetings with other students.</p>
            <ul className="mt-4 space-y-2">
              {loading ? (
                <li className="text-sm text-slate-500">Loading…</li>
              ) : sessionPreview.length ? (
                sessionPreview.map((s) => (
                  <li key={s.id} className="text-sm text-slate-800">
                    <div className="font-medium text-slate-900">{s.title || 'Session'}</div>
                    <div className="text-xs text-slate-500">
                      with {nameFor(s)} · {new Date(s.start_at).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })}
                    </div>
                  </li>
                ))
              ) : (
                <li className="text-sm text-slate-500">No upcoming sessions. Book with someone you matched with.</li>
              )}
            </ul>
            <div className="mt-4 flex flex-col gap-2">
              <Link to="/sessions">
                <Button className="w-full" variant="secondary">
                  Session list
                </Button>
              </Link>
              <Link to="/sessions/book">
                <Button className="w-full">Book a session</Button>
              </Link>
            </div>
          </Card>

          <Card className="border border-slate-200/80 bg-gradient-to-b from-white to-slate-50/80 p-5 shadow-sm">
            <div className="text-sm font-semibold text-slate-900">Quick actions</div>
            <p className="mt-2 text-sm text-slate-600">Jump into the most-used places.</p>
            <div className="mt-4 flex flex-col gap-2">
              <Link to="/explore">
                <Button className="w-full" variant="secondary">
                  Explore skills
                </Button>
              </Link>
              <Link to="/messages">
                <Button className="w-full" variant="secondary">
                  Messages
                </Button>
              </Link>
              <Link to="/onboarding">
                <Button className="w-full" variant="secondary">
                  Edit teach / learn
                </Button>
              </Link>
            </div>
          </Card>
        </div>

        <div className="mt-8 grid gap-4 lg:grid-cols-2">
          <Card className="border border-slate-200/80 p-5">
            <div className="text-sm font-semibold text-slate-900">You teach</div>
            <div className="mt-3 flex flex-wrap gap-2">
              {teachSkills.length ? (
                teachSkills.map((s) => (
                  <span
                    key={s}
                    className="rounded-full border border-slate-200/80 bg-white px-3 py-1 text-sm text-slate-800 shadow-sm"
                  >
                    {s}
                  </span>
                ))
              ) : (
                <span className="text-sm text-slate-500">Add skills in onboarding to get matches.</span>
              )}
            </div>
          </Card>

          <Card className="border border-slate-200/80 p-5">
            <div className="text-sm font-semibold text-slate-900">You want to learn</div>
            <div className="mt-3 flex flex-wrap gap-2">
              {learnSkills.length ? (
                learnSkills.map((s) => (
                  <span
                    key={s}
                    className="rounded-full border border-brand-100 bg-brand-50/90 px-3 py-1 text-sm text-brand-900"
                  >
                    {s}
                  </span>
                ))
              ) : (
                <span className="text-sm text-slate-500">Add learning goals to improve match quality.</span>
              )}
            </div>
          </Card>
        </div>
      </Container>
    </div>
  )
}
