import { useEffect, useState } from 'react'
import { fetchAdminStats, listAllUserSkills, listUsers } from '../../../services/admin'
import { Container } from '../../../components/layout/Container'
import { Card } from '../../../components/ui/Card'

export function AdminReportsPage() {
  const [s, setS] = useState<{ users: number; sessions: number; skills: number } | null>(null)
  const [u, setU] = useState(0)
  const [sk, setSk] = useState(0)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    let c = true
    void (async () => {
      try {
        const st = await fetchAdminStats()
        if (c) setS(st)
        const us = await listUsers()
        if (c) setU(us.filter((x) => x.onboarded).length)
        const all = await listAllUserSkills()
        if (c) setSk(all.length)
      } catch (e) {
        if (c) setErr(e instanceof Error ? e.message : 'Load failed')
      }
    })()
    return () => {
      c = false
    }
  }, [])

  return (
    <div className="py-8">
      <Container>
        <div className="text-2xl font-semibold text-slate-900">Reports</div>
        <div className="text-sm text-slate-600">A lightweight health snapshot (expand later).</div>
        {err ? <div className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-100">{err}</div> : null}
        <div className="mt-6 space-y-3">
          <Card className="p-4 text-sm text-slate-700">
            Onboarded users: <span className="font-semibold text-slate-900">{u}</span>
          </Card>
          <Card className="p-4 text-sm text-slate-700">
            Total `user_skills` rows: <span className="font-semibold text-slate-900">{sk}</span>
          </Card>
          <Card className="p-4 text-sm text-slate-700">
            Distinct skills (set): <span className="font-semibold text-slate-900">{s?.skills ?? '—'}</span> · sessions:{' '}
            <span className="font-semibold text-slate-900">{s?.sessions ?? '—'}</span> · all profiles:{' '}
            <span className="font-semibold text-slate-900">{s?.users ?? '—'}</span>
          </Card>
        </div>
      </Container>
    </div>
  )
}
