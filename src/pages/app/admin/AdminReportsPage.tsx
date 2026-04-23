import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchAdminReportBundle, fetchAdminStats, type AdminReportBundle } from '../../../services/admin'
import {
  AdminAlert,
  AdminPageHeader,
  AdminPageLayout,
  AdminStatCard,
} from '../../../components/admin/AdminChrome'

export function AdminReportsPage() {
  const [stats, setStats] = useState<{ users: number; sessions: number; skills: number } | null>(null)
  const [bundle, setBundle] = useState<AdminReportBundle | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let c = true
    setLoading(true)
    void (async () => {
      try {
        const [st, rep] = await Promise.all([fetchAdminStats(), fetchAdminReportBundle()])
        if (c) {
          setStats(st)
          setBundle(rep)
        }
      } catch (e) {
        if (c) setErr(e instanceof Error ? e.message : 'Load failed')
      } finally {
        if (c) setLoading(false)
      }
    })()
    return () => {
      c = false
    }
  }, [])

  const maxPopular = Math.max(1, ...(bundle?.popularSkills.map((p) => p.usageCount) ?? [1]))

  return (
    <AdminPageLayout theme="dark">
      <AdminPageHeader
        theme="dark"
        title="Reports & analytics"
        description="Match estimate (from sampled users), most popular skills, and most active members — good for a presentation-style overview."
      />
      {err ? <AdminAlert theme="dark">{err}</AdminAlert> : null}
      {loading && !err ? <p className="mb-6 text-sm text-slate-300">Loading reports…</p> : null}

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <AdminStatCard
          label="Total users"
          value={stats?.users ?? (loading ? '—' : '0')}
          theme="dark"
          accent="amber"
          subtext="Profiles"
        />
        <AdminStatCard
          label="Total sessions"
          value={stats?.sessions ?? (loading ? '—' : '0')}
          theme="dark"
          accent="violet"
          subtext="In sessions table"
        />
        <AdminStatCard
          label="Distinct skills"
          value={stats?.skills ?? (loading ? '—' : '0')}
          theme="dark"
          accent="sky"
          subtext="Unique names in user_skills"
        />
        <AdminStatCard
          label="Match pairs (est.)"
          value={bundle?.matchEstimate.pairs ?? (loading ? '—' : '0')}
          theme="dark"
          accent="slate"
          subtext={bundle?.matchEstimate.note ?? 'From get_user_matches sample'}
        />
      </div>

      {bundle?.matchEstimate.note ? (
        <p className="mb-6 rounded-xl border border-slate-600/50 bg-slate-900/80 px-4 py-3 text-sm text-slate-300">
          <span className="font-semibold text-white">How matches are counted: </span>
          {bundle.matchEstimate.note}
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-[1.25rem] border border-slate-600/50 bg-slate-900/80 p-6 ring-1 ring-slate-600/40">
          <h2 className="text-sm font-semibold text-white">Most popular skills</h2>
          <p className="mt-1 text-sm text-slate-400">From list_skills (usage in user_skills).</p>
          {!loading && !bundle?.popularSkills.length ? (
            <p className="mt-4 text-sm text-slate-400">No data — RPC may be unavailable or no skills yet.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {(bundle?.popularSkills ?? []).map((p) => (
                <li key={p.name}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="max-w-[70%] truncate font-medium capitalize text-slate-100" title={p.name}>
                      {p.name}
                    </span>
                    <span className="tabular-nums font-medium text-slate-400">{p.usageCount}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-800/90">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-500/80 to-violet-500/70"
                      style={{ width: `${(p.usageCount / maxPopular) * 100}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-[1.25rem] border border-slate-600/50 bg-slate-900/80 p-6 ring-1 ring-slate-600/40">
          <h2 className="text-sm font-semibold text-white">Most active users</h2>
          <p className="mt-1 text-sm text-slate-400">Weighted: skill rows + session host / guest.</p>
          {!loading && !bundle?.mostActive.length ? (
            <p className="mt-4 text-sm text-slate-400">No activity yet.</p>
          ) : (
            <ul className="mt-4 space-y-2 text-sm">
              {(bundle?.mostActive ?? []).map((u, i) => (
                <li
                  key={u.userId}
                  className="flex items-center justify-between gap-2 border-b border-slate-700/60 pb-2 last:border-0"
                >
                  <span className="flex min-w-0 items-baseline gap-2">
                    <span className="w-5 shrink-0 text-xs font-medium text-slate-500">{i + 1}.</span>
                    <Link
                      to={`/admin/users/${u.userId}`}
                      className="truncate font-medium text-amber-200 underline decoration-amber-500/50 underline-offset-2 hover:text-amber-100"
                    >
                      {u.displayName}
                    </Link>
                  </span>
                  <span className="shrink-0 tabular-nums font-medium text-slate-400">{u.activityScore} pts</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="mt-8 flex flex-wrap gap-2 text-sm">
        <Link
          to="/admin/sessions"
          className="inline-flex rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-2 font-medium text-amber-50 transition hover:bg-amber-500/25"
        >
          View sessions
        </Link>
        <Link
          to="/admin/skills"
          className="inline-flex rounded-lg border border-slate-500/70 bg-slate-800/40 px-3 py-2 font-medium text-slate-100 transition hover:bg-slate-800"
        >
          Skills detail
        </Link>
        <Link
          to="/admin/users"
          className="inline-flex rounded-lg border border-slate-500/70 bg-slate-800/40 px-3 py-2 font-medium text-slate-100 transition hover:bg-slate-800"
        >
          All users
        </Link>
      </div>
    </AdminPageLayout>
  )
}
