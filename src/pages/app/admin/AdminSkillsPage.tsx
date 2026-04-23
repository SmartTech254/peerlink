import { useCallback, useEffect, useMemo, useState } from 'react'
import { adminDeleteSkillEverywhere, listAllUserSkills, listPopularSkillsFromRpc, type PopularSkill } from '../../../services/admin'
import {
  AdminAlert,
  AdminLoadingLine,
  AdminPageHeader,
  AdminPageLayout,
  AdminStatCard,
} from '../../../components/admin/AdminChrome'
import { clsx } from 'clsx'

export function AdminSkillsPage() {
  const [rows, setRows] = useState<{ skill: string; kind: 'teach' | 'learn' }[]>([])
  const [popular, setPopular] = useState<PopularSkill[]>([])
  const [err, setErr] = useState<string | null>(null)
  const [okMsg, setOkMsg] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [purgeBusy, setPurgeBusy] = useState<string | null>(null)

  const reloadSkills = useCallback(() => {
    return Promise.all([listAllUserSkills(), listPopularSkillsFromRpc(15)]).then(([r, pop]) => {
      setRows(r)
      setPopular(pop)
    })
  }, [])

  useEffect(() => {
    let c = true
    setLoading(true)
    void reloadSkills()
      .catch((e) => c && setErr(e instanceof Error ? e.message : 'Load failed'))
      .finally(() => c && setLoading(false))
    return () => {
      c = false
    }
  }, [reloadSkills])

  const purgeSkill = (name: string) => {
    if (!window.confirm(`Remove the skill “${name}” (all users, case-insensitive match)? This cannot be undone.`)) return
    setErr(null)
    setOkMsg(null)
    setPurgeBusy(name)
    void (async () => {
      try {
        const n = await adminDeleteSkillEverywhere(name)
        await reloadSkills()
        setOkMsg(`Removed ${n} user_skills row(s).`)
      } catch (e) {
        setErr(e instanceof Error ? e.message : 'Purge failed')
      } finally {
        setPurgeBusy(null)
      }
    })()
  }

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

  const totals = useMemo(() => {
    let teach = 0
    let learn = 0
    for (const [, c] of bySkill) {
      teach += c.teach
      learn += c.learn
    }
    return { teach, learn, distinct: bySkill.length }
  }, [bySkill])

  const maxPopular = useMemo(() => Math.max(1, ...popular.map((p) => p.usageCount)), [popular])

  return (
    <AdminPageLayout theme="dark">
      <AdminPageHeader
        theme="dark"
        title="Skills"
        description="Popular skills (database ranking) plus a full list aggregated from user_skills with teach / learn mention counts."
      />
      {okMsg ? (
        <AdminAlert theme="dark">
          <span className="text-emerald-200">{okMsg}</span>
        </AdminAlert>
      ) : null}
      {err ? <AdminAlert theme="dark">{err}</AdminAlert> : null}
      {loading ? (
        <div className="mb-6">
          <AdminLoadingLine theme="dark" />
        </div>
      ) : null}
      {!loading ? (
        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          <AdminStatCard label="Listed skills" value={totals.distinct} theme="dark" accent="amber" subtext="Unique names" />
          <AdminStatCard label="Teach rows" value={totals.teach} theme="dark" accent="violet" subtext="In user_skills" />
          <AdminStatCard label="Learn rows" value={totals.learn} theme="dark" accent="sky" subtext="In user_skills" />
        </div>
      ) : null}
      {popular.length ? (
        <div className="mb-10 rounded-[1.25rem] border border-amber-400/35 bg-amber-950/20 p-6 ring-1 ring-amber-500/25">
          <h2 className="text-sm font-semibold text-amber-50">Most popular (by usage count)</h2>
          <p className="mt-1 text-sm text-amber-100/80">From list_skills — same signal as the Reports page.</p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {popular.map((p) => (
              <li key={p.name}>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="max-w-[75%] truncate font-medium capitalize text-slate-50">{p.name}</span>
                  <span className="tabular-nums font-medium text-slate-400">{p.usageCount}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-500/80 to-fuchsia-500/60"
                    style={{ width: `${(p.usageCount / maxPopular) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : !loading ? (
        <p className="mb-6 text-sm text-slate-400">Popular ranking unavailable (list_skills returned no rows or RPC missing).</p>
      ) : null}
      <h2 className="mb-3 text-sm font-semibold text-slate-300">Full skill list (aggregated)</h2>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {bySkill.map(([name, c]) => (
          <div
            key={name}
            className={clsx(
              'group relative overflow-hidden rounded-[1.25rem] border border-slate-600/50 bg-slate-900/80 p-5',
              'transition duration-200 hover:-translate-y-0.5 hover:border-amber-500/35 motion-reduce:transition-none motion-reduce:hover:translate-y-0',
            )}
          >
            <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-violet-500/60 via-fuchsia-500/50 to-sky-500/60" />
            <div className="min-w-0">
              <div className="text-sm font-semibold capitalize text-white">{name}</div>
              <div className="mt-3 flex flex-wrap gap-2">
                <span className="inline-flex rounded-full bg-violet-500/25 px-2.5 py-0.5 text-xs font-medium text-violet-100 ring-1 ring-violet-400/40">
                  Teach {c.teach}
                </span>
                <span className="inline-flex rounded-full bg-sky-500/25 px-2.5 py-0.5 text-xs font-medium text-sky-100 ring-1 ring-sky-400/40">
                  Learn {c.learn}
                </span>
              </div>
              <div className="mt-3">
                <button
                  type="button"
                  disabled={!!purgeBusy}
                  onClick={() => purgeSkill(name)}
                  className="text-xs font-semibold text-red-200 underline decoration-red-400/80 underline-offset-2 transition hover:text-red-100 disabled:opacity-50"
                >
                  {purgeBusy === name ? 'Removing…' : 'Remove from all users'}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
      {!loading && !bySkill.length ? <p className="mt-4 text-sm text-slate-400">No skills in user_skills yet.</p> : null}
    </AdminPageLayout>
  )
}
