import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import {
  deleteMessage,
  listConversationsForMe,
  listMessages,
  sendMessage,
  subscribeToMessages,
  unsubscribeChannel,
} from '../../services/messages'
import type { ConversationListItem } from '../../services/messages'
import { Container } from '../../components/layout/Container'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'

function formatMsgTime(iso: string) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
}

function readErr(e: unknown, fallback: string) {
  if (e instanceof Error) return e.message
  if (e && typeof e === 'object' && 'message' in e && typeof (e as { message: string }).message === 'string') {
    return (e as { message: string }).message
  }
  return fallback
}

export function MessagesPage() {
  const auth = useAuth()
  const [sp, setSp] = useSearchParams()
  const active = sp.get('c') ?? ''
  const [convs, setConvs] = useState<ConversationListItem[]>([])
  const [msgs, setMsgs] = useState<{ id: string; sender_id: string; body: string; created_at: string }[]>([])
  const [text, setText] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const me = auth.status === 'signed_in' ? auth.user.id : ''

  useEffect(() => {
    if (auth.status === 'loading') return
    if (auth.status !== 'signed_in') {
      setLoading(false)
      setErr(null)
      setConvs([])
      return
    }
    let c = true
    setLoading(true)
    setErr(null)
    listConversationsForMe()
      .then((r) => {
        if (c) setConvs(r)
      })
      .catch((e) => c && setErr(readErr(e, 'Could not load chats')))
      .finally(() => c && setLoading(false))
    return () => {
      c = false
    }
  }, [auth.status])

  useEffect(() => {
    if (!active) {
      setMsgs([])
      return
    }
    let c = true
    listMessages(active)
      .then((m) => c && setMsgs(m))
      .catch((e) => c && setErr(readErr(e, 'Could not load messages')))
    const ch = subscribeToMessages(active, () => {
      void listMessages(active).then((m) => c && setMsgs(m))
    })
    return () => {
      c = false
      unsubscribeChannel(ch)
    }
  }, [active])

  const title = useMemo(
    () => convs.find((x) => x.conversationId === active)?.otherName ?? 'Chat',
    [active, convs],
  )

  async function onDeleteMessage(messageId: string) {
    if (!active) return
    if (!window.confirm('Delete this message? The other person will no longer see it.')) return
    setDeletingId(messageId)
    setErr(null)
    try {
      await deleteMessage(messageId)
      setMsgs(await listMessages(active))
    } catch (e) {
      setErr(readErr(e, 'Could not delete message'))
    } finally {
      setDeletingId(null)
    }
  }

  async function onSend(e: React.FormEvent) {
    e.preventDefault()
    if (!active) return
    const body = text.trim()
    if (!body) return
    setSending(true)
    setErr(null)
    try {
      await sendMessage(active, body)
      setText('')
      setMsgs(await listMessages(active))
    } catch (err) {
      setErr(err instanceof Error ? err.message : 'Send failed')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="min-h-[calc(100vh-76px)] bg-[#f6f7fb] py-8">
      <Container>
        <div>
          <div className="text-2xl font-semibold text-slate-900">Messages</div>
          <p className="text-sm text-slate-600">Chats with your matches. New messages stream in when realtime is enabled.</p>
        </div>

        {err ? <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{err}</div> : null}

        <div className="mt-6 flex min-h-[min(32rem,70vh)] max-h-[calc(100vh-12rem)] flex-col gap-4 lg:min-h-[28rem] lg:grid lg:max-h-[calc(100vh-10rem)] lg:grid-cols-12">
          <Card className="flex min-h-0 flex-1 flex-col overflow-hidden border border-slate-200/80 p-0 shadow-sm lg:col-span-4">
            <div className="shrink-0 border-b border-slate-200 bg-white px-3 py-3 text-sm font-semibold text-slate-900">Conversations</div>
            <div className="min-h-0 flex-1 overflow-y-auto p-2">
              {loading ? <div className="p-2 text-sm text-slate-600">Loading…</div> : null}
              {convs.map((c) => {
                const selected = c.conversationId === active
                return (
                  <button
                    type="button"
                    key={c.conversationId}
                    className={[
                      'w-full rounded-xl p-3 text-left transition',
                      selected ? 'bg-brand-50 ring-1 ring-brand-100' : 'hover:bg-slate-50',
                    ].join(' ')}
                    onClick={() => setSp({ c: c.conversationId })}
                  >
                    <div className="text-sm font-semibold text-slate-900">{c.otherName}</div>
                    <div className="mt-0.5 truncate text-xs text-slate-600">{c.lastBody ?? 'No messages yet'}</div>
                  </button>
                )
              })}
              {!convs.length && !loading ? (
                <div className="p-3 text-sm text-slate-500">No conversations yet. Open a match and tap Message.</div>
              ) : null}
            </div>
          </Card>

          <Card className="flex min-h-0 flex-[2] flex-col overflow-hidden border border-slate-200/80 p-0 shadow-sm lg:col-span-8">
            <div className="shrink-0 border-b border-slate-200 bg-gradient-to-r from-white to-slate-50 px-3 py-3 text-sm font-semibold text-slate-900">
              {active ? title : 'Select a chat'}
            </div>
            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
              {active ? (
                msgs.length ? (
                  msgs.map((m) => {
                    const mine = m.sender_id === me
                    return (
                      <div key={m.id} className={mine ? 'flex flex-col items-end' : 'flex flex-col items-start'}>
                        <div
                          className={[
                            'max-w-[min(36rem,85%)] rounded-2xl px-3 py-2 text-sm',
                            mine ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-900',
                          ].join(' ')}
                        >
                          {m.body}
                        </div>
                        <div className="mt-0.5 flex items-center gap-2 text-[0.7rem] text-slate-400">
                          <span>{formatMsgTime(m.created_at)}</span>
                          {mine ? (
                            <button
                              type="button"
                              className="font-medium text-red-600 hover:underline disabled:opacity-50"
                              disabled={deletingId === m.id}
                              onClick={() => void onDeleteMessage(m.id)}
                            >
                              {deletingId === m.id ? 'Deleting…' : 'Delete'}
                            </button>
                          ) : null}
                        </div>
                      </div>
                    )
                  })
                ) : (
                  <div className="text-sm text-slate-500">No messages yet. Say hi below.</div>
                )
              ) : (
                <div className="text-sm text-slate-500">Pick someone from the list to start chatting.</div>
              )}
            </div>
            <form className="shrink-0 border-t border-slate-200 bg-white p-3" onSubmit={(e) => void onSend(e)}>
              <div className="flex gap-2">
                <Input
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={active ? 'Type a message…' : 'Select a chat first'}
                  disabled={!active}
                />
                <Button type="submit" disabled={!active || sending}>
                  {sending ? 'Sending…' : 'Send'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </Container>
    </div>
  )
}
