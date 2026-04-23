import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AuthShell } from '../components/layout/AuthShell'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { PasswordInput } from '../components/ui/PasswordInput'
import { Label } from '../components/ui/Label'
import { clearStudentShellAccess } from '../lib/peerlinkShellAccess'
import { formatAuthError, signInWithEmail } from '../services/auth'
import { fetchProfileRow } from '../services/profile'
import { requireSupabase, supabaseConfigured } from '../services/supabaseClient'

export function LoginPage() {
  const nav = useNavigate()
  const location = useLocation()
  const { from, justRegistered } = useMemo(
    () => ({
      from: (location.state as { from?: string } | null)?.from ?? '/dashboard',
      justRegistered: Boolean((location.state as { registered?: boolean } | null)?.registered),
    }),
    [location.state],
  )

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await signInWithEmail({ email: email.trim(), password })
      if (supabaseConfigured) {
        const { data: authData } = await requireSupabase().auth.getUser()
        const userId = authData.user?.id
        if (userId) {
          try {
            const row = await fetchProfileRow(userId)
            if (row?.is_admin === true) {
              clearStudentShellAccess()
              nav('/admin', { replace: true })
              return
            }
          } catch {
            // If profile can’t be read, continue with normal post-login route
          }
        }
      }
      nav(from, { replace: true })
    } catch (err) {
      setError(formatAuthError(err, 'Login failed'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell title="Welcome back!" subtitle="Login to your PeerLink account.">
      <form className="space-y-4" onSubmit={onSubmit}>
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
          <PasswordInput
            id="password"
            autoComplete="current-password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <div className="flex items-center justify-between pt-1">
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" className="h-4 w-4 rounded border-slate-300" />
            Remember me
          </label>
          <Link className="text-sm font-semibold text-brand-700 hover:underline" to="/forgot-password">
            Forgot password?
          </Link>
        </div>

        {justRegistered ? (
          <div className="rounded-xl border border-sky-200 bg-sky-50 p-3 text-sm text-sky-900">
            Account created. If your project requires email confirmation, check your inbox — then sign in here. You can
            go straight to onboarding if you&apos;re already signed in.
          </div>
        ) : null}
        {error ? <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700 ring-1 ring-red-100">{error}</div> : null}

        <Button className="w-full" type="submit" disabled={busy}>
          {busy ? 'Logging in…' : 'Login'}
        </Button>

        <div className="relative py-2">
          <div className="absolute inset-0 flex items-center">
            <div className="h-px w-full bg-slate-200" />
          </div>
          <div className="relative flex justify-center">
            <span className="bg-white px-3 text-xs font-semibold text-slate-400">OR</span>
          </div>
        </div>

        <div className="flex justify-center gap-3">
          {['G', 'in', 'f', 'x'].map((t) => (
            <button
              key={t}
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-slate-50 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"
            >
              {t}
            </button>
          ))}
        </div>

        <div className="text-center text-sm text-slate-600">
          New here?{' '}
          <Link className="font-semibold text-brand-700 hover:underline" to="/register">
            Create account
          </Link>
        </div>
      </form>
    </AuthShell>
  )
}

