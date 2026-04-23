import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { useAuth } from '../hooks/useAuth'
import { fetchUserSkills } from '../services/profile'
import { fetchMyMatches } from '../services/matches'
import { fetchRsvpSnapshot, listMySessions, resolveName } from '../services/sessions'
import type { MatchRow, SessionRow } from '../types/peerlink'
import { clsx } from 'clsx'

function splitUpcoming(sessions: SessionRow[]) {
  const now = Date.now()
  const upcoming = sessions
    .filter((s) => s.status === 'upcoming' && new Date(s.start_at).getTime() >= now)
    .sort((a, b) => new Date(a.start_at).getTime() - new Date(b.start_at).getTime())
  return { upcoming }
}

function relativeWhen(iso: string) {
  const start = new Date(iso)
  if (Number.isNaN(start.getTime())) return ''
  const today = new Date()
  const d0 = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()
  const d1 = new Date(start.getFullYear(), start.getMonth(), start.getDate()).getTime()
  const diffDays = Math.round((d1 - d0) / 86400000)
  if (diffDays === 0) return 'Today'
  if (diffDays === 1) return 'Tomorrow'
  if (diffDays >= 2 && diffDays <= 6) return start.toLocaleDateString(undefined, { weekday: 'long' })
  return start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

function formatTime12(iso: string) {
  return new Date(iso).toLocaleString(undefined, { hour: 'numeric', minute: '2-digit', hour12: true })
}

const barItems = [
  { label: 'Matches', key: 'matches' as const },
  { label: 'Sessions', key: 'sessions' as const },
  { label: 'Skills', key: 'skills' as const },
  { label: 'Messages', key: 'messages' as const },
  { label: 'Community', key: 'community' as const },
]

function ScheduleSkeleton() {
  return (
    <div className="space-y-3" aria-hidden>
      {[1, 2, 3].map((i) => (
        <div key={i} className="flex gap-3">
          <div className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-slate-200" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="h-4 w-3/4 max-w-[200px] animate-pulse rounded-md bg-slate-200" />
            <div className="h-3 w-1/2 max-w-[140px] animate-pulse rounded bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function DashboardPage() {
  const auth = useAuth()
  const [matches, setMatches] = useState<MatchRow[]>([])
  const [sessions, setSessions] = useState<SessionRow[]>([])
  const [names, setNames] = useState<Record<string, string>>({})
  const [loadErr, setLoadErr] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [rsvpCount, setRsvpCount] = useState<Record<string, number>>({})
  const [rsvpMe, setRsvpMe] = useState<Record<string, boolean>>({})

  const me = auth.status === 'signed_in' ? auth.user.id : ''
  const [teachSkills, setTeachSkills] = useState<string[]>([])
  const [learnSkills, setLearnSkills] = useState<string[]>([])

  useEffect(() => {
    if (auth.status !== 'signed_in' || !me) return
    let c = true
    setLoading(true)
    void (async () => {
      try {
        const [m, s, sk] = await Promise.all([fetchMyMatches(), listMySessions(), fetchUserSkills(me)])
        if (!c) return
        setMatches(m)
        setSessions(s)
        setTeachSkills(sk.teach)
        setLearnSkills(sk.learn)
        const { upcoming: up } = splitUpcoming(s)
        const ids = [
          ...new Set(
            up.slice(0, 8).map((r) => {
              if (r.is_campus_event) return r.host_id
              const other = r.host_id === me ? r.guest_id! : r.host_id
              return other
            }),
          ),
        ]
        const n: Record<string, string> = {}
        for (const id of ids) {
          n[id] = await resolveName(id)
        }
        if (c) setNames(n)

        const campusIds = up.filter((x) => x.is_campus_event).map((x) => x.id)
        const { counts, going } = await fetchRsvpSnapshot(campusIds, me)
        if (!c) return
        setRsvpCount(counts)
        const g: Record<string, boolean> = {}
        for (const id of going) g[id] = true
        setRsvpMe(g)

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
  const scheduleItems = upcoming.slice(0, 5)
  const nextUp = upcoming[0]

  function nameFor(s: SessionRow) {
    if (s.is_campus_event) {
      return names[s.host_id] ? `${names[s.host_id]}` : 'Open campus'
    }
    const other = s.host_id === me ? s.guest_id! : s.host_id
    return names[other] ?? 'Peer'
  }

  const displayName = (auth.user.user_metadata?.full_name as string | undefined) ?? auth.user.email ?? 'there'
  const firstName = displayName.split(/\s+/)[0] ?? displayName

  const maxBar = Math.max(matches.length, upcoming.length, teachSkills.length + learnSkills.length, 1)
  const barHeights: Record<string, number> = {
    matches: Math.round((matches.length / maxBar) * 100) || 8,
    sessions: Math.round((upcoming.length / maxBar) * 100) || 8,
    skills: Math.round(((teachSkills.length + learnSkills.length) / Math.max(maxBar, 1)) * 100) || 8,
    messages: 24,
    community: 20,
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Home</h1>
        <p className="mt-0.5 text-sm text-slate-600">Your campus hub for matches, sessions, and skills.</p>
      </div>

      {loadErr ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 transition duration-200">
          {loadErr}
        </div>
      ) : null}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_280px] xl:items-start">
        <div className="flex min-w-0 flex-col gap-6">
          {/* Hero + next up */}
          <div className="relative overflow-hidden rounded-[1.75rem] border border-slate-200/90 bg-gradient-to-br from-slate-900 via-slate-900 to-brand-900 p-6 text-white shadow-xl shadow-slate-900/15 sm:p-8">
            <div
              className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-gradient-to-br from-sky-400/25 to-brand-500/20 blur-3xl"
              aria-hidden
            />
            <div
              className="pointer-events-none absolute bottom-0 left-0 h-32 w-full bg-gradient-to-t from-black/20 to-transparent"
              aria-hidden
            />

            <div className="relative">
              {loading ? (
                <div className="space-y-4">
                  <div className="h-7 w-48 animate-pulse rounded-lg bg-white/20" />
                  <div className="h-4 w-full max-w-md animate-pulse rounded bg-white/10" />
                  <div className="h-10 w-40 animate-pulse rounded-xl bg-white/10" />
                </div>
              ) : (
                <>
                  <p className="text-sm font-medium uppercase tracking-wider text-sky-200/90">Welcome back</p>
                  <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Hi, {firstName}</h2>
                  <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-300">
                    {matches.length} match{matches.length === 1 ? '' : 'es'} · {upcoming.length} upcoming
                    {upcoming.length ? ' on your schedule' : ''}
                    {matches.length + upcoming.length > 0 ? ' — ' : ' '}
                    {matches.length === 0 && upcoming.length === 0
                      ? 'Start with Explore, then book or host a session.'
                      : null}
                    {matches.length > 0 || upcoming.length > 0 ? (
                      <Link
                        to="/matches"
                        className="font-semibold text-sky-300 underline decoration-sky-500/50 underline-offset-2 hover:text-white"
                      >
                        Review activity
                      </Link>
                    ) : null}
                    {matches.length + upcoming.length > 0 ? '.' : null}
                  </p>

                  {nextUp ? (
                    <div className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm sm:p-5">
                      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-sky-300/90">Next up</p>
                      <p className="mt-1 text-lg font-semibold leading-snug sm:text-xl">
                        {nextUp.title || (nextUp.is_campus_event ? 'Open campus session' : '1:1 session')}
                      </p>
                      <p className="mt-1.5 text-sm text-slate-200">
                        <span className="font-medium text-white">{relativeWhen(nextUp.start_at)}</span>
                        <span className="text-slate-400"> · </span>
                        {formatTime12(nextUp.start_at)}
                        {nextUp.is_campus_event ? (
                          <>
                            <span className="text-slate-400"> · </span>
                            <span>Hosted by {nameFor(nextUp)}</span>
                            {rsvpCount[nextUp.id] != null && rsvpCount[nextUp.id]! > 0 ? (
                              <span className="text-sky-200/90"> · {rsvpCount[nextUp.id]} going</span>
                            ) : null}
                            {rsvpMe[nextUp.id] ? <span className="ml-1 text-emerald-300">· You’re in</span> : null}
                          </>
                        ) : (
                          <>
                            <span className="text-slate-400"> · </span>
                            <span>with {nameFor(nextUp)}</span>
                          </>
                        )}
                      </p>
                    </div>
                  ) : (
                    <div className="mt-6 rounded-2xl border border-dashed border-white/20 bg-white/5 px-4 py-5 text-center text-sm text-slate-300 sm:px-6">
                      <p className="font-medium text-white">Your schedule is open</p>
                      <p className="mt-1 text-slate-400">Host a campus event or book a 1:1 to see it here.</p>
                    </div>
                  )}

                  <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                    <Link
                      to="/explore"
                      className={clsx(
                        'inline-flex h-11 w-full min-w-0 items-center justify-center rounded-xl border border-white/30 bg-white/10 text-sm font-semibold text-white shadow-sm transition hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/80',
                        'sm:min-w-[7.5rem] sm:flex-1',
                      )}
                    >
                      Explore
                    </Link>
                    <Link
                      to="/sessions/book"
                      className={clsx(
                        'inline-flex h-11 w-full min-w-0 items-center justify-center rounded-xl bg-white text-sm font-semibold text-slate-900 shadow-lg shadow-black/20 transition hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60',
                        'sm:min-w-[7.5rem] sm:flex-1',
                      )}
                    >
                      Post open event
                    </Link>
                    <Link
                      to="/sessions/book"
                      state={{ defaultKind: '1:1' } as { defaultKind: '1:1' }}
                      className={clsx(
                        'inline-flex h-11 w-full min-w-0 items-center justify-center rounded-xl border-2 border-white/50 bg-transparent text-sm font-semibold text-white transition hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/50',
                        'sm:min-w-[7.5rem] sm:flex-1',
                      )}
                    >
                      Book 1:1
                    </Link>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="group border border-slate-200/80 p-5 shadow-sm transition duration-300 hover:-translate-y-0.5 hover:shadow-md motion-reduce:transition-none motion-reduce:hover:transform-none">
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-semibold text-slate-900">Activity mix</div>
                <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-800 ring-1 ring-brand-100">
                  {loading ? '…' : matches.length} matches
                </span>
              </div>
              <p className="mt-2 text-sm text-slate-600">How your PeerLink story is distributed right now.</p>
              <div
                className="mt-5 flex h-36 items-end justify-between gap-1.5 rounded-2xl bg-slate-50/80 px-2 pb-1 pt-3"
                role="img"
                aria-label="Activity mix"
              >
                {barItems.map((b) => (
                  <div key={b.key} className="flex flex-1 flex-col items-center justify-end gap-1">
                    <div
                      className="w-full min-h-[4px] max-w-10 rounded-t-lg bg-gradient-to-t from-brand-600/90 to-sky-400/80 transition-all duration-500 ease-out"
                      style={{ height: `${Math.max(12, barHeights[b.key] ?? 20)}%` }}
                    />
                    <span className="w-full text-center text-[10px] font-medium text-slate-500">{b.label}</span>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="group border border-slate-200/80 p-5 shadow-sm transition duration-300 hover:-translate-y-0.5 hover:shadow-md motion-reduce:transition-none motion-reduce:hover:transform-none">
              <div className="text-sm font-semibold text-slate-900">Linked peers</div>
              <p className="mt-2 text-sm text-slate-600">Your latest skill matches — say hello on Messages.</p>
              <ul className="mt-4 space-y-2">
                {loading ? (
                  <li className="text-sm text-slate-500">Loading…</li>
                ) : previewMatches.length ? (
                  previewMatches.map((m) => (
                    <li
                      key={m.matched_user_id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-100/90 bg-white px-3 py-2 text-sm transition duration-200 hover:border-sky-200/80 hover:shadow-sm"
                    >
                      <span className="truncate font-medium text-slate-800">{m.full_name ?? 'Peer'}</span>
                      <span className="shrink-0 text-xs text-slate-500">{m.teach?.[0] ?? m.learn?.[0] ?? '—'}</span>
                    </li>
                  ))
                ) : (
                  <li className="text-sm text-slate-500">No matches yet — try Explore.</li>
                )}
              </ul>
            </Card>
          </div>

          {/* Single schedule surface */}
          <section className="overflow-hidden rounded-[1.5rem] border border-slate-200/90 bg-gradient-to-b from-white to-slate-50/80 shadow-[var(--shadow-card)]">
            <div className="border-b border-slate-200/80 bg-white/80 px-5 py-4 sm:px-6">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Coming up</h2>
                  <p className="mt-0.5 text-xs text-slate-500">1:1 and open campus — times in 12-hour · your timezone</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link to="/sessions">
                    <Button type="button" variant="secondary" className="!py-2 !text-xs">
                      All sessions
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
            <div className="p-5 sm:p-6">
              {loading ? (
                <ScheduleSkeleton />
              ) : scheduleItems.length ? (
                <ol className="relative space-y-0 before:absolute before:left-[5px] before:top-3 before:h-[calc(100%-1rem)] before:w-px before:bg-gradient-to-b before:from-brand-400/60 before:via-sky-300/50 before:to-slate-200">
                  {scheduleItems.map((s) => {
                    const campus = s.is_campus_event
                    const nGoing = rsvpCount[s.id] ?? 0
                    return (
                      <li key={s.id} className="relative pb-6 pl-8 last:pb-0">
                        <span
                          className={clsx(
                            'absolute left-0 top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white shadow ring-2',
                            campus ? 'bg-sky-500 ring-sky-200' : 'bg-violet-500 ring-violet-200',
                          )}
                          aria-hidden
                        />
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <div className="font-semibold text-slate-900">
                            {campus && (
                              <span className="mr-1.5 inline-block rounded-md bg-sky-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-sky-800 ring-1 ring-sky-200/80">
                                Open
                              </span>
                            )}
                            {!campus && (
                              <span className="mr-1.5 inline-block rounded-md bg-violet-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-violet-800 ring-1 ring-violet-200/80">
                                1:1
                              </span>
                            )}
                            {s.title || (campus ? 'Campus session' : 'Session')}
                          </div>
                          <div className="shrink-0 text-right text-xs text-slate-500">
                            <span className="font-medium text-slate-700">{relativeWhen(s.start_at)}</span>
                            <span className="text-slate-300"> · </span>
                            {formatTime12(s.start_at)}
                          </div>
                        </div>
                        <p className="mt-1 text-sm text-slate-600">
                          {campus ? (
                            <>
                              Hosted by <span className="font-medium text-slate-800">{nameFor(s)}</span>
                              {nGoing > 0 && <span className="text-slate-500"> · {nGoing} going</span>}
                              {rsvpMe[s.id] && <span className="ml-1 text-emerald-600">· You’re going</span>}
                            </>
                          ) : (
                            <>
                              with <span className="font-medium text-slate-800">{nameFor(s)}</span>
                            </>
                          )}
                        </p>
                      </li>
                    )
                  })}
                </ol>
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 px-4 py-8 text-center">
                  <p className="text-sm font-medium text-slate-800">Nothing on the calendar yet</p>
                  <p className="mt-1 text-sm text-slate-500">Post an open event for the whole campus, or book time with a match.</p>
                  <div className="mt-4 flex flex-col justify-center gap-2 sm:flex-row">
                    <Link to="/sessions/book">
                      <Button>Post open event</Button>
                    </Link>
                    <Link to="/sessions">
                      <Button variant="secondary">Go to sessions</Button>
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </section>

          <div className="grid gap-4 md:grid-cols-2">
            <Card className="group border border-slate-200/80 bg-gradient-to-b from-white to-slate-50/80 p-5 shadow-sm transition duration-200 hover:shadow-md">
              <div className="text-sm font-semibold text-slate-900">Quick links</div>
              <p className="mt-2 text-sm text-slate-600">Jump back in.</p>
              <div className="mt-4 flex flex-col gap-2">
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
                <Link to="/community">
                  <Button className="w-full" variant="secondary">
                    Community
                  </Button>
                </Link>
              </div>
            </Card>

            <div className="grid gap-4 sm:grid-cols-1">
              <Card className="border border-slate-200/80 p-5 transition duration-200 hover:shadow-sm">
                <div className="text-sm font-semibold text-slate-900">You teach</div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {teachSkills.length ? (
                    teachSkills.map((s) => (
                      <span
                        key={s}
                        className="rounded-full border border-slate-200/80 bg-white px-3 py-1 text-sm text-slate-800 shadow-sm transition hover:border-sky-200"
                      >
                        {s}
                      </span>
                    ))
                  ) : (
                    <span className="text-sm text-slate-500">
                      Add in{' '}
                      <Link to="/profile" className="font-medium text-brand-700 underline">
                        Profile
                      </Link>
                      .
                    </span>
                  )}
                </div>
              </Card>
              <Card className="border border-slate-200/80 p-5 transition duration-200 hover:shadow-sm">
                <div className="text-sm font-semibold text-slate-900">You want to learn</div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {learnSkills.length ? (
                    learnSkills.map((s) => (
                      <span
                        key={s}
                        className="rounded-full border border-brand-100 bg-brand-50/90 px-3 py-1 text-sm text-brand-900 transition hover:border-brand-200"
                      >
                        {s}
                      </span>
                    ))
                  ) : (
                    <span className="text-sm text-slate-500">
                      Add in{' '}
                      <Link to="/profile" className="font-medium text-brand-700 underline">
                        Profile
                      </Link>
                      .
                    </span>
                  )}
                </div>
              </Card>
            </div>
          </div>
        </div>

        <aside className="flex flex-col gap-4">
          <div className="rounded-[1.25rem] border border-slate-200/80 bg-white p-5 shadow-sm transition duration-200 hover:shadow-md">
            <div className="text-sm font-semibold text-slate-900">At a glance</div>
            <p className="mt-1 text-xs text-slate-500">Tap to go deeper.</p>
            <ul className="mt-4 space-y-3">
              {[
                { label: 'Open matches', value: loading ? '…' : String(matches.length), to: '/matches' },
                { label: 'On schedule', value: loading ? '…' : String(upcoming.length), to: '/sessions' },
                { label: 'Teach skills', value: String(teachSkills.length), to: '/onboarding' },
                { label: 'Learn skills', value: String(learnSkills.length), to: '/onboarding' },
              ].map((row) => (
                <li key={row.label}>
                  <Link
                    to={row.to}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-slate-100/90 px-3 py-2.5 text-sm transition duration-200 hover:border-sky-200/80 hover:bg-sky-50/50"
                  >
                    <span className="text-slate-600">{row.label}</span>
                    <span className="font-semibold text-slate-900">{row.value}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-[1.25rem] border border-slate-200/80 bg-gradient-to-br from-slate-50 to-white p-5 shadow-sm">
            <div className="text-sm font-semibold text-slate-900">Shortcuts</div>
            <p className="mt-1 text-xs text-slate-500">Most-used flows.</p>
            <ul className="mt-3 space-y-1 text-sm">
              <li>
                <Link to="/explore" className="block rounded-lg px-2 py-2 font-medium text-brand-800 hover:bg-brand-50/80">
                  Explore people →
                </Link>
              </li>
              <li>
                <Link to="/sessions/book" className="block rounded-lg px-2 py-2 font-medium text-brand-800 hover:bg-brand-50/80">
                  New open event →
                </Link>
              </li>
              <li>
                <Link to="/matches" className="block rounded-lg px-2 py-2 font-medium text-slate-700 hover:bg-slate-100/80">
                  All matches →
                </Link>
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  )
}
