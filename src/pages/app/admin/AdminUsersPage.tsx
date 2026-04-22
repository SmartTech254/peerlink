import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listUsers } from '../../../services/admin'
import { Container } from '../../../components/layout/Container'
import { Card } from '../../../components/ui/Card'

export function AdminUsersPage() {
  const [rows, setRows] = useState<
    {
      id: string
      full_name: string | null
      email: string | null
      onboarded: boolean
      is_admin: boolean
      created_at: string
    }[]
  >([])
  const [err, setErr] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let c = true
    setLoading(true)
    listUsers()
      .then((r) => c && setRows(r))
      .catch((e) => c && setErr(e instanceof Error ? e.message : 'Load failed'))
      .finally(() => c && setLoading(false))
    return () => {
      c = false
    }
  }, [])

  return (
    <div className="py-8">
      <Container>
        <div className="text-2xl font-semibold text-slate-900">Users</div>
        <div className="text-sm text-slate-600">Read-only list from `profiles`.</div>
        {err ? <div className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-100">{err}</div> : null}
        {loading ? <div className="mt-4 text-sm text-slate-600">Loading…</div> : null}
        <Card className="mt-4 overflow-x-auto p-0">
          <table className="w-full min-w-[800px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="p-3">Name</th>
                <th className="p-3">Email</th>
                <th className="p-3">Onboarded</th>
                <th className="p-3">Admin</th>
                <th className="p-3">Profile</th>
                <th className="p-3">Created</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-slate-100 last:border-0">
                  <td className="p-3 font-medium text-slate-900">{r.full_name ?? '—'}</td>
                  <td className="p-3 text-slate-700">{r.email ?? '—'}</td>
                  <td className="p-3 text-slate-700">{r.onboarded ? 'yes' : 'no'}</td>
                  <td className="p-3 text-slate-700">{r.is_admin ? 'yes' : 'no'}</td>
                  <td className="p-3">
                    <Link to={`/users/${r.id}`} className="text-sm font-semibold text-brand-700 hover:underline">
                      View
                    </Link>
                  </td>
                  <td className="p-3 text-slate-600">{new Date(r.created_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        {!loading && !rows.length ? <div className="mt-4 text-sm text-slate-600">No rows.</div> : null}
      </Container>
    </div>
  )
}
