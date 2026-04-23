import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AuthCard } from '../components/layout/AuthCard'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Label } from '../components/ui/Label'
import { clearStudentShellAccess } from '../lib/peerlinkShellAccess'
import { completeOnboarding, fetchProfileRow } from '../services/profile'
import { useAuth } from '../hooks/useAuth'

function parseTags(raw: string) {
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 12)
}

export function OnboardingPage() {
  const auth = useAuth()
  const nav = useNavigate()

  const defaultName = useMemo(() => {
    if (auth.status !== 'signed_in') return 'there'
    return auth.user.user_metadata?.full_name ?? auth.user.email ?? 'there'
  }, [auth])

  const [bio, setBio] = useState('')
  const [teach, setTeach] = useState('')
  const [learn, setLearn] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await completeOnboarding({
        bio: bio.trim(),
        teachSkills: parseTags(teach),
        learnSkills: parseTags(learn),
      })
      if (auth.status === 'signed_in') {
        let next: string = '/dashboard'
        try {
          const row = await fetchProfileRow(auth.user.id)
          if (row?.is_admin === true) {
            clearStudentShellAccess()
            next = '/admin'
          }
        } catch {
          // keep /dashboard
        }
        nav(next, { replace: true })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save onboarding')
    } finally {
      setBusy(false)
    }
  }

  if (auth.status !== 'signed_in') {
    return null
  }

  return (
    <AuthCard title={`Welcome, ${defaultName}`} subtitle="Finish setup so PeerLink can match you fast.">
      <form className="space-y-4" onSubmit={onSubmit}>
        <div className="space-y-2">
          <Label htmlFor="bio">Short bio</Label>
          <Input
            id="bio"
            placeholder="What do you enjoy learning/teaching?"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="teach">Skills you teach (comma-separated)</Label>
          <Input
            id="teach"
            placeholder="e.g. JavaScript, Calculus, Figma"
            value={teach}
            onChange={(e) => setTeach(e.target.value)}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="learn">Skills you want (comma-separated)</Label>
          <Input
            id="learn"
            placeholder="e.g. React, Data structures"
            value={learn}
            onChange={(e) => setLearn(e.target.value)}
            required
          />
        </div>

        {error ? <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700 ring-1 ring-red-100">{error}</div> : null}

        <Button className="w-full" type="submit" disabled={busy}>
          {busy ? 'Saving…' : 'Continue to dashboard'}
        </Button>
      </form>
    </AuthCard>
  )
}
