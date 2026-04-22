import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AuthShell } from '../components/layout/AuthShell'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Label } from '../components/ui/Label'
import { requireSupabase } from '../services/supabaseClient'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const supabase = requireSupabase()
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim())
      if (error) throw error
      setDone(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send reset email')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell title="Forgot password" subtitle="We’ll email you a reset link.">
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

        {error ? <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700 ring-1 ring-red-100">{error}</div> : null}
        {done ? (
          <div className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700 ring-1 ring-emerald-100">
            Reset link sent. Check your inbox (and spam).
          </div>
        ) : null}

        <Button className="w-full" type="submit" disabled={busy}>
          {busy ? 'Sending…' : 'Send reset link'}
        </Button>

        <div className="text-center text-sm text-slate-600">
          <Link className="font-semibold text-brand-700 hover:underline" to="/login">
            Back to login
          </Link>
        </div>
      </form>
    </AuthShell>
  )
}

