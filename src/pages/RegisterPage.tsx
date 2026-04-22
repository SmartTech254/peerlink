import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthShell } from '../components/layout/AuthShell'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Label } from '../components/ui/Label'
import { signUpWithEmail } from '../services/auth'

function looksLikeUniversityEmail(email: string) {
  const domain = email.split('@')[1]?.toLowerCase() ?? ''
  return domain.endsWith('.edu') || domain.includes('university') || domain.includes('college')
}

export function RegisterPage() {
  const nav = useNavigate()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const cleanedEmail = email.trim()
      if (!looksLikeUniversityEmail(cleanedEmail)) {
        throw new Error('Please use a university email (e.g. name@university.edu).')
      }
      const { session } = await signUpWithEmail({ email: cleanedEmail, password, fullName: fullName.trim() })
      if (!session) {
        nav('/login', { replace: true, state: { registered: true } })
        return
      }
      nav('/onboarding', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell title="Welcome!" subtitle="Create your PeerLink account in seconds.">
      <form className="space-y-4" onSubmit={onSubmit}>
        <div className="space-y-2">
          <Label htmlFor="fullName">Full name</Label>
          <Input
            id="fullName"
            placeholder="Jane Doe"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@university.edu"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            required
          />
        </div>

        {error ? <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700 ring-1 ring-red-100">{error}</div> : null}

        <Button className="w-full" type="submit" disabled={busy}>
          {busy ? 'Creating…' : 'Create account'}
        </Button>

        <div className="text-center text-xs text-slate-500">
          By signing up, you agree to our <span className="font-semibold">Terms</span> and <span className="font-semibold">Privacy</span>.
        </div>

        <div className="text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link className="font-semibold text-brand-700 hover:underline" to="/login">
            Login
          </Link>
        </div>
      </form>
    </AuthShell>
  )
}

