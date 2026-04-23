import { useEffect, useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { updatePassword } from '../../services/settings'
import { updateMyProfile } from '../../services/profile'
import { Container } from '../../components/layout/Container'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { PasswordInput } from '../../components/ui/PasswordInput'
import { Label } from '../../components/ui/Label'
import { Link } from 'react-router-dom'

export function SettingsPage() {
  const auth = useAuth()
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [bio, setBio] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const user = auth.status === 'signed_in' ? auth.user : null
  useEffect(() => {
    if (!user) return
    setBio((user.user_metadata?.bio as string | undefined) ?? '')
  }, [user])

  if (!user) return null

  async function onPassword(e: React.FormEvent) {
    e.preventDefault()
    setErr(null)
    setOk(null)
    if (pw !== pw2) {
      setErr('Passwords do not match')
      return
    }
    setBusy(true)
    try {
      await updatePassword(pw)
      setPw('')
      setPw2('')
      setOk('Password updated')
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not update')
    } finally {
      setBusy(false)
    }
  }

  async function onProfile(e: React.FormEvent) {
    e.preventDefault()
    setErr(null)
    setOk(null)
    setBusy(true)
    try {
      await updateMyProfile({ bio })
      setOk('Profile info updated')
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not update')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="py-8">
      <Container>
        <div>
          <div className="text-2xl font-semibold text-slate-900">Settings</div>
          <div className="text-sm text-slate-600">Supabase account settings + a quick profile update.</div>
        </div>

        <div className="mt-2 text-sm text-slate-500">
          <Link className="font-semibold text-brand-700 hover:underline" to="/profile">
            Full profile editor
          </Link>
        </div>

        {err ? <div className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800 ring-1 ring-red-100">{err}</div> : null}
        {ok ? <div className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800 ring-1 ring-emerald-100">{ok}</div> : null}

        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <Card className="p-5">
            <div className="text-sm font-semibold text-slate-900">Change password</div>
            <form className="mt-3 space-y-3" onSubmit={(e) => void onPassword(e)}>
              <div className="space-y-1">
                <Label htmlFor="p1">New password</Label>
                <PasswordInput
                  id="p1"
                  value={pw}
                  onChange={(e) => setPw(e.target.value)}
                  autoComplete="new-password"
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="p2">Confirm</Label>
                <PasswordInput
                  id="p2"
                  value={pw2}
                  onChange={(e) => setPw2(e.target.value)}
                  autoComplete="new-password"
                  required
                />
              </div>
              <Button className="w-full" type="submit" disabled={busy}>
                {busy ? 'Saving…' : 'Update password'}
              </Button>
            </form>
          </Card>

          <Card className="p-5">
            <div className="text-sm font-semibold text-slate-900">Profile snippet</div>
            <form className="mt-3 space-y-3" onSubmit={(e) => void onProfile(e)}>
              <div className="space-y-1">
                <Label htmlFor="b">Bio</Label>
                <Input id="b" value={bio} onChange={(e) => setBio(e.target.value)} />
              </div>
              <Button className="w-full" type="submit" disabled={busy}>
                {busy ? 'Saving…' : 'Save bio'}
              </Button>
            </form>
          </Card>
        </div>
      </Container>
    </div>
  )
}
