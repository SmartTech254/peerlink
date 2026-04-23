import { useEffect, useState } from 'react'
import { listSessionsForAdmin, type AdminSessionRow } from '../../../services/admin'
import { requireSupabase } from '../../../services/supabaseClient'
import {
  AdminAlert,
  AdminLoadingLine,
  AdminPageHeader,
  AdminPageLayout,
  AdminTableCard,
} from '../../../components/admin/AdminChrome'

type Row = AdminSessionRow & { hostName: string; guestName: string }

export function AdminSessionsPage() {
  const [rows, setRows] = useState<Row[]>([])
  const [err, setErr] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let c = true
    setLoading(true)
    void (async () => {
      try {
        const list = await listSessionsForAdmin(200)
        const ids = [...new Set(list.flatMap((s) => [s.host_id, s.guest_id].filter(Boolean) as string[]))]
        const nameMap = new Map<string, string>()
        if (ids.length) {
          const supabase = requireSupabase()
          const { data } = await supabase.from('profiles').select('id, full_name, email').in('id', ids)
          for (const p of (data ?? []) as { id: string; full_name: string | null; email: string | null }[]) {
            nameMap.set(p.id, p.full_name || p.email || p.id.slice(0, 8))
          }
        }
        if (!c) return
        setRows(
          list.map((s) => ({
            ...s,
            hostName: nameMap.get(s.host_id) ?? s.host_id.slice(0, 8),
            guestName: s.guest_id ? (nameMap.get(s.guest_id) ?? s.guest_id.slice(0, 8)) : '— (open campus)',
          })),
        )
        setErr(null)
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

  return (
    <AdminPageLayout theme="dark">
      <AdminPageHeader
        theme="dark"
        title="Sessions"
        description="Monitor all scheduled sessions: who met whom, when, and status. Read-only; session policies still apply in Supabase."
      />
      {err ? <AdminAlert theme="dark">{err}</AdminAlert> : null}
      {loading ? (
        <div className="mb-6">
          <AdminLoadingLine theme="dark" />
        </div>
      ) : null}
      <AdminTableCard theme="dark">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="border-b border-slate-600/60 bg-slate-900/95 text-xs font-bold uppercase tracking-wide text-slate-300">
              <tr>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Host</th>
                <th className="px-4 py-3">Guest</th>
                <th className="px-4 py-3">Start (local)</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/60">
              {rows.map((r) => (
                <tr key={r.id} className="text-slate-200">
                  <td className="px-4 py-2.5 font-medium text-white">{r.title || '—'}</td>
                  <td className="px-4 py-2.5 text-slate-200">{r.hostName}</td>
                  <td className="px-4 py-2.5 text-slate-200">{r.guestName}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-slate-300">
                    {r.start_at ? new Date(r.start_at).toLocaleString() : '—'}
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="inline-flex rounded-full bg-slate-800/90 px-2 py-0.5 text-xs font-medium text-amber-100 ring-1 ring-amber-500/25">
                      {r.status}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-slate-400">
                    {r.created_at ? new Date(r.created_at).toLocaleString() : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AdminTableCard>
      {!loading && !rows.length ? <p className="mt-4 text-sm text-slate-400">No sessions in the table.</p> : null}
    </AdminPageLayout>
  )
}
