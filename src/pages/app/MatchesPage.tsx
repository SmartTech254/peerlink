import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { fetchMyMatches } from '../../services/matches'
import { getOrCreateConversation } from '../../services/messages'
import { Container } from '../../components/layout/Container'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import type { MatchRow } from '../../types/peerlink'

export function MatchesPage() {
  const nav = useNavigate()
  const [rows, setRows] = useState<MatchRow[]>([])
  const [err, setErr] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState<string | null>(null)

  useEffect(() => {
    let c = true
    setLoading(true)
    fetchMyMatches()
      .then((r) => c && setRows(r))
      .catch((e) => c && setErr(e instanceof Error ? e.message : 'Could not load matches'))
      .finally(() => c && setLoading(false))
    return () => {
      c = false
    }
  }, [])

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
        <div>
          <div className="text-2xl font-semibold text-slate-900">Matches</div>
          <div className="text-sm text-slate-600">Complementary teach/learn overlap (SQL function).</div>
        </div>

        {err ? <div className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800 ring-1 ring-red-100">{err}</div> : null}
        {loading ? <div className="mt-4 text-sm text-slate-600">Loading…</div> : null}

        <div className="mt-6 space-y-3">
          {rows.map((m) => (
            <Card key={m.matched_user_id} className="p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900">{m.full_name ?? 'Peer'}</div>
                  <div className="mt-1 text-sm text-slate-600">{m.bio || '—'}</div>
                  <div className="mt-2 text-xs text-slate-500">{m.reason}</div>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <Link to={`/users/${m.matched_user_id}`}>
                    <Button type="button" variant="secondary">
                      View profile
                    </Button>
                  </Link>
                  <Button type="button" onClick={() => void openMessage(m.matched_user_id)} disabled={busy === m.matched_user_id}>
                    {busy === m.matched_user_id ? 'Opening…' : 'Message'}
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>

        {!loading && !rows.length && !err ? <div className="mt-6 text-sm text-slate-600">No matches yet — finish your skills and check back.</div> : null}
      </Container>
    </div>
  )
}
