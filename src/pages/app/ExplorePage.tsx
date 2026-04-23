import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { filterSkillStats, listSkillStats, type SkillStat } from '../../services/explore'
import { Container } from '../../components/layout/Container'
import { Input } from '../../components/ui/Input'
import { Label } from '../../components/ui/Label'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'

const filters = [
  { id: 'all', label: 'All' },
  { id: 'tech', label: 'Tech-like' },
  { id: 'academics', label: 'Academics-like' },
] as const

export function ExplorePage() {
  const [q, setQ] = useState('')
  const [cat, setCat] = useState<(typeof filters)[number]['id']>('all')
  const [all, setAll] = useState<SkillStat[]>([])
  const [err, setErr] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let c = true
    setLoading(true)
    listSkillStats()
      .then((r) => {
        if (c) setAll(r)
      })
      .catch((e) => {
        if (c) setErr(e instanceof Error ? e.message : 'Could not load skills')
      })
      .finally(() => c && setLoading(false))
    return () => {
      c = false
    }
  }, [])

  const shown = useMemo(() => filterSkillStats(all, q, cat), [all, q, cat])

  return (
    <div className="py-8">
      <Container>
        <div className="flex flex-col gap-1">
          <div className="text-2xl font-semibold text-slate-900">Explore skills</div>
          <div className="text-sm text-slate-600">
            Search skills, then open <strong>Find people teaching this</strong> to message someone who can help.
          </div>
        </div>

        <div className="mt-6 grid gap-3 md:grid-cols-3">
          <div className="md:col-span-2">
            <div className="space-y-2">
              <Label htmlFor="q">Search</Label>
              <Input id="q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. react, calculus, sql" />
            </div>
          </div>
          <div>
            <div className="space-y-2">
              <div className="text-sm font-medium text-slate-800">Heuristic filter</div>
              <div className="flex flex-wrap gap-2">
                {filters.map((f) => (
                  <Button
                    key={f.id}
                    type="button"
                    size="sm"
                    variant={cat === f.id ? 'primary' : 'secondary'}
                    onClick={() => setCat(f.id)}
                  >
                    {f.label}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {err ? <div className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-100">{err}</div> : null}
        {loading ? <div className="mt-6 text-sm text-slate-600">Loading…</div> : null}

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((s) => (
            <Card
              key={s.name}
              className="group relative overflow-hidden border border-slate-200/80 p-0 shadow-sm transition hover:border-brand-200/80 hover:shadow-md"
            >
              <div className="h-1 bg-gradient-to-r from-brand-500 via-fuchsia-500 to-cyan-500 opacity-80 transition group-hover:opacity-100" />
              <div className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900">{s.name}</div>
                    <div className="mt-1 text-xs text-slate-600">Listed by peers as teach or learn</div>
                  </div>
                  <div className="shrink-0 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-bold tabular-nums text-brand-900 ring-1 ring-brand-100">
                    {s.usage_count}×
                  </div>
                </div>
                <div className="mt-3">
                  <Link
                    to={`/explore/teachers?skill=${encodeURIComponent(s.name)}`}
                    className="inline-flex w-full items-center justify-center rounded-xl bg-brand-600 px-3 py-2 text-center text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700 sm:text-sm"
                  >
                    Find people teaching this
                  </Link>
                </div>
              </div>
            </Card>
          ))}
        </div>
        {!loading && !err && !shown.length ? (
          <div className="mt-6 text-sm text-slate-600">No skills match your filters — try clearing search.</div>
        ) : null}
      </Container>
    </div>
  )
}
