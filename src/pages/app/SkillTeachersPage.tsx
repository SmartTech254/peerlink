import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { fetchPeersWhoTeachSkill, type PeerTeachingSkill } from '../../services/explore'
import { getOrCreateConversation } from '../../services/messages'
import { Container } from '../../components/layout/Container'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'

export function SkillTeachersPage() {
  const [sp] = useSearchParams()
  const nav = useNavigate()
  const skill = sp.get('skill')?.trim() ?? ''
  const [rows, setRows] = useState<PeerTeachingSkill[]>([])
  const [err, setErr] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState<string | null>(null)

  useEffect(() => {
    if (!skill) {
      setRows([])
      setLoading(false)
      return
    }
    let c = true
    setLoading(true)
    setErr(null)
    fetchPeersWhoTeachSkill(skill)
      .then((r) => c && setRows(r))
      .catch((e) => c && setErr(e instanceof Error ? e.message : 'Could not load peers'))
      .finally(() => c && setLoading(false))
    return () => {
      c = false
    }
  }, [skill])

  async function openMessage(peerId: string) {
    setBusy(peerId)
    setErr(null)
    try {
      const conv = await getOrCreateConversation(peerId)
      nav(`/messages?c=${encodeURIComponent(conv)}`)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not open chat')
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="py-8">
      <Container>
        <div className="text-sm text-slate-600">
          <Link to="/explore" className="font-semibold text-brand-700 hover:underline">
            ← Back to Explore
          </Link>
        </div>

        <div className="mt-4">
          <h1 className="text-2xl font-semibold text-slate-900">People teaching {skill || 'this skill'}</h1>
          <p className="mt-1 text-sm text-slate-600">
            Connect with a peer to message them. Add “{skill || 'this skill'}” to your <strong>learn</strong> list in{' '}
            <Link to="/profile" className="font-medium text-brand-700 underline">
              Profile
            </Link>{' '}
            to improve your automatic matches, too.
          </p>
        </div>

        {!skill ? (
          <p className="mt-6 text-sm text-slate-600">Pick a skill from Explore to see who teaches it.</p>
        ) : null}
        {err ? <div className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800 ring-1 ring-red-100">{err}</div> : null}
        {loading && skill ? <div className="mt-4 text-sm text-slate-600">Loading…</div> : null}

        <div className="mt-6 space-y-3">
          {rows.map((p) => (
            <Card key={p.userId} className="p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-slate-200/80 bg-slate-100">
                    {p.avatarUrl ? <img src={p.avatarUrl} alt="" className="h-full w-full object-cover" /> : null}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900">{p.fullName ?? 'Peer'}</div>
                    <div className="mt-0.5 text-xs font-medium text-brand-800">Teaches: {p.skill}</div>
                    {p.bio ? <p className="mt-1 line-clamp-2 text-sm text-slate-600">{p.bio}</p> : null}
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <Link to={`/users/${p.userId}`}>
                    <Button type="button" variant="secondary">
                      View profile
                    </Button>
                  </Link>
                  <Button type="button" onClick={() => void openMessage(p.userId)} disabled={busy === p.userId}>
                    {busy === p.userId ? 'Opening…' : 'Message'}
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>

        {!loading && skill && !err && !rows.length ? (
          <p className="mt-6 text-sm text-slate-600">No one has listed this as a teach skill yet — check back or try another topic.</p>
        ) : null}
      </Container>
    </div>
  )
}
