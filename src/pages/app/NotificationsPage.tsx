import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listMyNotifications, markRead } from '../../services/notifications'
import type { NotificationRow } from '../../types/peerlink'
import { Container } from '../../components/layout/Container'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'

function typeMeta(type: string): { label: string; className: string } {
  const t = (type || '').toLowerCase()
  if (t.includes('message'))
    return { label: 'Message', className: 'bg-sky-50 text-sky-900 ring-sky-100' }
  if (t.includes('match'))
    return { label: 'Match', className: 'bg-fuchsia-50 text-fuchsia-900 ring-fuchsia-100' }
  if (t.includes('session'))
    return { label: 'Session', className: 'bg-amber-50 text-amber-900 ring-amber-100' }
  return { label: type || 'Alert', className: 'bg-slate-100 text-slate-700 ring-slate-200' }
}

export function NotificationsPage() {
  const [rows, setRows] = useState<NotificationRow[]>([])
  const [err, setErr] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let c = true
    setLoading(true)
    listMyNotifications()
      .then((r) => c && setRows(r))
      .catch((e) => c && setErr(e instanceof Error ? e.message : 'Could not load'))
      .finally(() => c && setLoading(false))
    return () => {
      c = false
    }
  }, [])

  async function onRead(n: NotificationRow) {
    if (n.read) return
    try {
      await markRead(n.id)
      setRows((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)))
    } catch {
      // optional
    }
  }

  return (
    <div className="min-h-[calc(100vh-76px)] bg-[#f6f7fb] py-8">
      <Container>
        <div>
          <div className="text-2xl font-semibold text-slate-900">Notifications</div>
          <p className="text-sm text-slate-600">Messages, matches, sessions, and other alerts from your activity.</p>
        </div>

        {err ? <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{err}</div> : null}
        {loading ? <div className="mt-4 text-sm text-slate-600">Loading…</div> : null}

        <div className="mt-4 space-y-2">
          {rows.map((n) => {
            const { label, className: badge } = typeMeta(n.type)
            return (
              <Card
                key={n.id}
                className={[
                  'border p-4 shadow-sm transition',
                  n.read ? 'border-slate-200/80 bg-white' : 'border-brand-200/60 bg-gradient-to-r from-white to-brand-50/30',
                ].join(' ')}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${badge}`}>{label}</span>
                      <div className="text-sm font-semibold text-slate-900">{n.title}</div>
                    </div>
                    {n.body ? <div className="mt-1 text-sm text-slate-600">{n.body}</div> : null}
                    <div className="mt-2 text-xs text-slate-500">{new Date(n.created_at).toLocaleString()}</div>
                  </div>
                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <span
                      className={[
                        'rounded-full px-2 py-0.5 text-xs font-semibold',
                        n.read ? 'bg-slate-100 text-slate-600' : 'bg-brand-50 text-brand-800 ring-1 ring-brand-100',
                      ].join(' ')}
                    >
                      {n.read ? 'read' : 'new'}
                    </span>
                    {n.link ? (
                      <Link to={n.link} className="text-sm font-semibold text-brand-700 hover:underline" onClick={() => void onRead(n)}>
                        Open
                      </Link>
                    ) : null}
                    {!n.read ? (
                      <Button type="button" size="sm" variant="secondary" onClick={() => void onRead(n)}>
                        Mark read
                      </Button>
                    ) : null}
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
        {!loading && !rows.length ? <div className="mt-4 text-sm text-slate-600">You’re all caught up — no notifications yet.</div> : null}
      </Container>
    </div>
  )
}
