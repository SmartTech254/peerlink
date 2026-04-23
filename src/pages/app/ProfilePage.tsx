import { useEffect, useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { fetchUserSkills, updateMyProfile, updateMySkills } from '../../services/profile'
import { averageRatingForUser } from '../../services/feedback'
import { requireSupabase } from '../../services/supabaseClient'
import { Container } from '../../components/layout/Container'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Label } from '../../components/ui/Label'
import { StarRating } from '../../components/ui/StarRating'
import { starSummary } from '../../lib/starSummary'

function parseTags(raw: string) {
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 24)
}

export function ProfilePage() {
  const auth = useAuth()
  const user = auth.status === 'signed_in' ? auth.user : null

  const [bio, setBio] = useState('')
  const [teach, setTeach] = useState('')
  const [learn, setLearn] = useState('')
  const [teachTags, setTeachTags] = useState<string[]>([])
  const [learnTags, setLearnTags] = useState<string[]>([])
  const [avatar, setAvatar] = useState<string | null>(null)
  const [rating, setRating] = useState<{ avg: number; count: number }>({ avg: 0, count: 0 })
  const [err, setErr] = useState<string | null>(null)
  const [ok, setOk] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!user) return
    setBio((user.user_metadata?.bio as string | undefined) ?? '')
    setTeach((user.user_metadata?.teach_skills as string[] | undefined)?.join(', ') ?? '')
    setLearn((user.user_metadata?.learn_skills as string[] | undefined)?.join(', ') ?? '')
    setTeachTags((user.user_metadata?.teach_skills as string[] | undefined) ?? [])
    setLearnTags((user.user_metadata?.learn_skills as string[] | undefined) ?? [])
    setAvatar((user.user_metadata?.avatar_url as string | undefined) ?? null)
    void fetchUserSkills(user.id).then((s) => {
      setTeach(s.teach.join(', '))
      setLearn(s.learn.join(', '))
      setTeachTags(s.teach)
      setLearnTags(s.learn)
    })
    void averageRatingForUser(user.id).then(setRating)
  }, [user])

  if (!user) return null

  async function onSaveProfile(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setErr(null)
    setOk(false)
    try {
      await updateMyProfile({ bio, avatarUrl: avatar })
      setOk(true)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not update')
    } finally {
      setBusy(false)
    }
  }

  async function onSaveSkills(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setErr(null)
    setOk(false)
    try {
      const t = parseTags(teach)
      const l = parseTags(learn)
      await updateMySkills(t, l)
      setTeachTags(t)
      setLearnTags(l)
      setOk(true)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not update')
    } finally {
      setBusy(false)
    }
  }

  async function onPickFile(f: File | null) {
    if (!f || !user) return
    setBusy(true)
    setErr(null)
    try {
      const supabase = requireSupabase()
      const path = `${user.id}/${Date.now()}-${f.name.replace(/[^a-zA-Z0-9._-]+/g, '_')}`
      const { error: upErr } = await supabase.storage.from('avatars').upload(path, f, { upsert: true })
      if (upErr) throw upErr
      const { data: pub } = supabase.storage.from('avatars').getPublicUrl(path)
      const url = pub.publicUrl
      setAvatar(url)
      await updateMyProfile({ avatarUrl: url })
      setOk(true)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Upload failed (bucket + migration required)')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="py-8">
      <Container>
        <div>
          <div className="text-2xl font-semibold text-slate-900">My profile</div>
          <div className="text-sm text-slate-600">
            Teach and learn lists are stored in <code className="text-slate-800">user_skills</code> and shown on your public profile, Explore, and
            matches.
          </div>
        </div>

        {err ? <div className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800 ring-1 ring-red-100">{err}</div> : null}
        {ok ? <div className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800 ring-1 ring-emerald-100">Saved.</div> : null}

        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <Card className="border border-slate-200/80 p-0 shadow-sm">
            <div className="bg-gradient-to-br from-white to-slate-50 px-5 py-4">
              <div className="text-sm font-semibold text-slate-900">Your profile</div>
            </div>
            <div className="p-5 pt-0">
              <div className="mt-2 flex items-start gap-4">
                <div className="h-16 w-16 overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-100 shadow-inner">
                  {avatar ? <img src={avatar} alt="" className="h-full w-full object-cover" /> : null}
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-900">{(user.user_metadata?.full_name as string) ?? user.email}</div>
                  <div className="mt-1 text-sm text-slate-600">{user.email}</div>
                  <div className="mt-2 text-sm text-slate-700">{bio || '—'}</div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <StarRating value={rating.avg} readOnly size="sm" />
                    <span className="text-sm text-slate-600">{starSummary(rating.avg, rating.count)}</span>
                  </div>
                </div>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div>
                  <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Teach</div>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {teachTags.length
                      ? teachTags.map((s) => (
                          <span key={s} className="rounded-full border border-slate-200/80 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-800">
                            {s}
                          </span>
                        ))
                      : '—'}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Learn</div>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {learnTags.length
                      ? learnTags.map((s) => (
                          <span key={s} className="rounded-full border border-brand-100 bg-brand-50/90 px-2.5 py-0.5 text-xs font-medium text-brand-900">
                            {s}
                          </span>
                        ))
                      : '—'}
                  </div>
                </div>
              </div>
            </div>
          </Card>

          <Card className="p-5">
            <div className="text-sm font-semibold text-slate-900">Edit profile</div>
            <form className="mt-3 space-y-3" onSubmit={(e) => void onSaveProfile(e)}>
              <div className="space-y-1">
                <Label htmlFor="avatar">Image</Label>
                <Input id="avatar" type="file" accept="image/*" onChange={(e) => void onPickFile(e.target.files?.[0] ?? null)} />
                <div className="text-xs text-slate-500">Uploads to the `avatars` storage bucket (SQL migration + bucket).</div>
              </div>
              <div className="space-y-1">
                <Label htmlFor="bio">Bio</Label>
                <Input id="bio" value={bio} onChange={(e) => setBio(e.target.value)} />
              </div>
              <Button className="w-full" type="submit" disabled={busy}>
                {busy ? 'Saving…' : 'Save profile info'}
              </Button>
            </form>
          </Card>
        </div>

        <Card className="mt-4 p-5">
          <div className="text-sm font-semibold text-slate-900">Skills</div>
          <form className="mt-3 space-y-3" onSubmit={(e) => void onSaveSkills(e)}>
            <div className="space-y-1">
              <Label htmlFor="t">Teach (comma-separated)</Label>
              <Input id="t" value={teach} onChange={(e) => setTeach(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="l">Learn (comma-separated)</Label>
              <Input id="l" value={learn} onChange={(e) => setLearn(e.target.value)} />
            </div>
            <Button className="w-full" type="submit" disabled={busy}>
              {busy ? 'Saving…' : 'Save skills'}
            </Button>
          </form>
        </Card>
      </Container>
    </div>
  )
}
