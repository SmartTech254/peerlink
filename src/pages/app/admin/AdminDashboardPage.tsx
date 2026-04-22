import { useEffect, useState } from 'react'
import { fetchAdminStats } from '../../../services/admin'
import { Container } from '../../../components/layout/Container'
import { Card } from '../../../components/ui/Card'

export function AdminDashboardPage() {
  const [s, setS] = useState<{ users: number; sessions: number; skills: number } | null>(null)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    let c = true
    fetchAdminStats()
      .then((x) => c && setS(x))
      .catch((e) => c && setErr(e instanceof Error ? e.message : 'Load failed'))
    return () => {
      c = false
    }
  }, [])

  return (
    <div className="py-8">
      <Container>
        <div className="text-2xl font-semibold text-slate-900">Admin dashboard</div>
        <div className="text-sm text-slate-600">Counts from Supabase (requires admin flag on your profile + migration).</div>
        {err ? <div className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-100">{err}</div> : null}
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <Card className="p-5">
            <div className="text-sm font-semibold text-slate-600">Users</div>
            <div className="mt-2 text-3xl font-semibold text-slate-900">{s?.users ?? '—'}</div>
          </Card>
          <Card className="p-5">
            <div className="text-sm font-semibold text-slate-600">Sessions</div>
            <div className="mt-2 text-3xl font-semibold text-slate-900">{s?.sessions ?? '—'}</div>
          </Card>
          <Card className="p-5">
            <div className="text-sm font-semibold text-slate-600">Distinct skills</div>
            <div className="mt-2 text-3xl font-semibold text-slate-900">{s?.skills ?? '—'}</div>
          </Card>
        </div>
      </Container>
    </div>
  )
}
