import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listUsersWithSkillSummary, type UserRowWithSkills } from '../../../services/admin'
import {
  AdminAlert,
  AdminLoadingLine,
  AdminPageHeader,
  AdminPageLayout,
  AdminTableCard,
} from '../../../components/admin/AdminChrome'

export function AdminUsersPage() {
  const [rows, setRows] = useState<UserRowWithSkills[]>([])
  const [err, setErr] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let c = true
    setLoading(true)
    listUsersWithSkillSummary()
      .then((r) => c && setRows(r))
      .catch((e) => c && setErr(e instanceof Error ? e.message : 'Load failed'))
      .finally(() => c && setLoading(false))
    return () => {
      c = false
    }
  }, [])

  return (
    <AdminPageLayout theme="dark">
      <AdminPageHeader
        theme="dark"
        title="User management"
        description="Directory of all profiles with teach / learn skills at a glance. Open details for a full read-only view."
      />
      {err ? <AdminAlert theme="dark">{err}</AdminAlert> : null}
      {loading ? (
        <div className="mb-6">
          <AdminLoadingLine theme="dark" />
        </div>
      ) : null}
      <AdminTableCard theme="dark">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] text-left text-sm">
            <thead className="sticky top-0 z-10 border-b border-slate-600/60 bg-slate-900/98 text-xs font-bold uppercase tracking-wide text-slate-300">
              <tr>
                <th className="whitespace-nowrap px-4 py-3.5">Name</th>
                <th className="whitespace-nowrap px-4 py-3.5">Email</th>
                <th className="px-4 py-3.5">Skills</th>
                <th className="whitespace-nowrap px-4 py-3.5">Onboarded</th>
                <th className="whitespace-nowrap px-4 py-3.5">Admin</th>
                <th className="whitespace-nowrap px-4 py-3.5">Details</th>
                <th className="whitespace-nowrap px-4 py-3.5">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/60">
              {rows.map((r) => (
                <tr key={r.id} className="bg-slate-950/30 transition-colors hover:bg-amber-500/10">
                  <td className="px-4 py-3 font-medium text-white">{r.full_name ?? '—'}</td>
                  <td className="px-4 py-3 text-slate-300">{r.email ?? '—'}</td>
                  <td className="max-w-[280px] px-4 py-3">
                    {(() => {
                      const chips: { s: string; t: 'teach' | 'learn' }[] = [
                        ...r.teachSkills.map((s) => ({ s, t: 'teach' as const })),
                        ...r.learnSkills.map((s) => ({ s, t: 'learn' as const })),
                      ]
                      const vis = chips.slice(0, 4)
                      const more = Math.max(0, chips.length - 4)
                      if (!chips.length) return <span className="text-xs text-slate-500">—</span>
                      return (
                        <div className="flex flex-wrap gap-1">
                          {vis.map((c) => (
                            <span
                              key={`${c.t}-${c.s}`}
                              className={
                                c.t === 'teach'
                                  ? 'inline-flex max-w-[110px] truncate rounded bg-violet-500/25 px-1.5 py-0.5 text-[10px] font-medium text-violet-100 ring-1 ring-violet-400/40'
                                  : 'inline-flex max-w-[110px] truncate rounded bg-sky-500/25 px-1.5 py-0.5 text-[10px] font-medium text-sky-100 ring-1 ring-sky-400/40'
                              }
                              title={c.s}
                            >
                              {c.t === 'teach' ? 'T' : 'L'}: {c.s}
                            </span>
                          ))}
                          {more ? <span className="self-center text-[10px] font-medium text-slate-400">+{more}</span> : null}
                        </div>
                      )
                    })()}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={
                        r.onboarded
                          ? 'inline-flex rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-200 ring-1 ring-emerald-500/30'
                          : 'inline-flex rounded-full bg-slate-700/60 px-2 py-0.5 text-xs font-medium text-slate-300 ring-1 ring-slate-500/80'
                      }
                    >
                      {r.onboarded ? 'Yes' : 'No'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {r.is_admin ? (
                      <span className="inline-flex rounded-full bg-amber-500/20 px-2 py-0.5 text-xs font-semibold text-amber-100 ring-1 ring-amber-500/40">
                        Admin
                      </span>
                    ) : (
                      <span className="text-slate-500/90">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      <Link
                        to={`/admin/users/${r.id}`}
                        className="inline-flex rounded-lg bg-amber-500/20 px-2.5 py-1 text-xs font-semibold text-amber-50 ring-1 ring-amber-400/45 transition hover:bg-amber-500/30"
                      >
                        View details
                      </Link>
                      <Link
                        to={`/users/${r.id}`}
                        className="text-xs font-medium text-slate-300 underline decoration-slate-500 underline-offset-2 hover:text-white"
                      >
                        Public
                      </Link>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-400">
                    {new Date(r.created_at).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AdminTableCard>
      {!loading && !rows.length ? <p className="mt-4 text-sm text-slate-400">No users in profiles.</p> : null}
    </AdminPageLayout>
  )
}
