import { useEffect, useMemo, useState } from 'react'
import { listAllUserSkills } from '../../../services/admin'
import { Container } from '../../../components/layout/Container'
import { Card } from '../../../components/ui/Card'

export function AdminSkillsPage() {
  const [rows, setRows] = useState<{ skill: string; kind: 'teach' | 'learn' }[]>([])
  const [err, setErr] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let c = true
    setLoading(true)
    listAllUserSkills()
      .then((r) => c && setRows(r))
      .catch((e) => c && setErr(e instanceof Error ? e.message : 'Load failed'))
      .finally(() => c && setLoading(false))
    return () => {
      c = false
    }
  }, [])

  const bySkill = useMemo(() => {
    const m = new Map<string, { teach: number; learn: number }>()
    for (const r of rows) {
      const k = r.skill.toLowerCase()
      const cur = m.get(k) ?? { teach: 0, learn: 0 }
      if (r.kind === 'teach') cur.teach += 1
      else cur.learn += 1
      m.set(k, cur)
    }
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]))
  }, [rows])

  return (
    <div className="py-8">
      <Container>
        <div className="text-2xl font-semibold text-slate-900">Skills</div>
        <div className="text-sm text-slate-600">All rows in `user_skills` (aggregated in the UI).</div>
        {err ? <div className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-100">{err}</div> : null}
        {loading ? <div className="mt-4 text-sm text-slate-600">Loading…</div> : null}
        <div className="mt-4 space-y-2">
          {bySkill.map(([name, c]) => (
            <Card key={name} className="p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="text-sm font-semibold text-slate-900">{name}</div>
                <div className="text-xs text-slate-600">
                  teach {c.teach} · learn {c.learn}
                </div>
              </div>
            </Card>
          ))}
        </div>
        {!loading && !bySkill.length ? <div className="mt-4 text-sm text-slate-600">No skills yet.</div> : null}
      </Container>
    </div>
  )
}
