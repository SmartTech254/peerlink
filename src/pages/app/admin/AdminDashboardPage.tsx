import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchAdminDashboardOverview, type AdminDashboardOverview } from '../../../services/admin'
import {
  AdminAlert,
  AdminLoadingLine,
  AdminPageHeader,
  AdminPageLayout,
  AdminStatCard,
} from '../../../components/admin/AdminChrome'

function IconUsers() {
  return (
    <svg className="h-6 w-6" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M16 11a4 4 0 10-8 0 4 4 0 008 0zm-8 6a6 6 0 0112 0v1H8v-1zm8-11a3 3 0 100-6 3 3 0 000 6zm-5.5 8.5a5 5 0 019 0v.5H8.5v-.5z" />
    </svg>
  )
}

function IconSessions() {
  return (
    <svg className="h-6 w-6" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M8 3v1H6a2 2 0 00-2 2v2h16V6a2 2 0 00-2-2h-2V3h-2v1h-2V3H8zm12 6H4v9a2 2 0 002 2h12a2 2 0 002-2V9z" />
    </svg>
  )
}

function IconSkills() {
  return (
    <svg className="h-6 w-6" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 22 12 18.77 5.82 22 7 14.14 2 9.27l6.91-1.01L12 2z" />
    </svg>
  )
}

export function AdminDashboardPage() {
  const [o, setO] = useState<AdminDashboardOverview | null>(null)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    let c = true
    fetchAdminDashboardOverview()
      .then((x) => c && setO(x))
      .catch((e) => c && setErr(e instanceof Error ? e.message : 'Load failed'))
    return () => {
      c = false
    }
  }, [])

  const s = o?.stats

  return (
    <AdminPageLayout theme="dark">
      <AdminPageHeader
        theme="dark"
        title="Admin dashboard"
        description="High-level summary: totals across users, sessions, and skills, plus recent signups and scheduled sessions for a quick health check."
      />
      {err ? <AdminAlert theme="dark">{err}</AdminAlert> : null}
      {!o && !err ? (
        <div className="mb-6">
          <AdminLoadingLine theme="dark" />
        </div>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <AdminStatCard
          label="Total users"
          value={s?.users ?? '—'}
          theme="dark"
          accent="violet"
          icon={<IconUsers />}
          subtext="Profiles in the database"
        />
        <AdminStatCard
          label="Total sessions"
          value={s?.sessions ?? '—'}
          theme="dark"
          accent="sky"
          icon={<IconSessions />}
          subtext="All session rows (host / guest meetings)"
        />
        <AdminStatCard
          label="Total unique skills"
          value={s?.skills ?? '—'}
          theme="dark"
          accent="amber"
          icon={<IconSkills />}
          subtext="Distinct skills across user_skills"
        />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="rounded-[1.25rem] border border-slate-600/50 bg-slate-900/80 p-5 ring-1 ring-slate-600/40">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-white">Recent signups</h2>
            <Link to="/admin/users" className="text-xs font-semibold text-amber-300 hover:text-amber-200">
              Users →
            </Link>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">Newest profiles (by account creation).</p>
          <ul className="mt-4 space-y-2">
            {o?.recentUsers?.length ? (
              o.recentUsers.map((u) => (
                <li
                  key={u.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-600/40 bg-slate-950/50 px-3 py-2 text-sm"
                >
                  <span className="min-w-0 truncate font-medium text-slate-100">{u.full_name || u.email || u.id}</span>
                  <span className="shrink-0 text-xs text-slate-400">
                    {u.created_at ? new Date(u.created_at).toLocaleString() : '—'}
                  </span>
                </li>
              ))
            ) : (
              <li className="text-sm text-slate-400">No recent data.</li>
            )}
          </ul>
        </div>

        <div className="rounded-[1.25rem] border border-slate-600/50 bg-slate-900/80 p-5 ring-1 ring-slate-600/40">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-white">Recent sessions</h2>
            <Link to="/admin/sessions" className="text-xs font-semibold text-amber-300 hover:text-amber-200">
              All sessions →
            </Link>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">Latest created sessions (not necessarily in the past).</p>
          <ul className="mt-4 space-y-2">
            {o?.recentSessions?.length ? (
              o.recentSessions.map((s) => (
                <li
                  key={s.id}
                  className="rounded-lg border border-slate-600/40 bg-slate-950/50 px-3 py-2 text-sm text-slate-200"
                >
                  <div className="font-medium text-white">{s.title || 'Session'}</div>
                  <div className="text-xs text-slate-400">
                    {s.hostLabel} → {s.guestLabel} · {s.status}
                  </div>
                  <div className="text-xs text-slate-400">
                    Start {s.start_at ? new Date(s.start_at).toLocaleString() : '—'}
                  </div>
                </li>
              ))
            ) : (
              <li className="text-sm text-slate-400">No sessions yet.</li>
            )}
          </ul>
        </div>
      </div>
    </AdminPageLayout>
  )
}
