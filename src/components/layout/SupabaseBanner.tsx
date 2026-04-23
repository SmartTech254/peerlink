import { supabaseConfigured } from '../../services/supabaseClient'
import { Container } from './Container'

export function SupabaseBanner() {
  if (supabaseConfigured) return null

  return (
    <div className="border-b border-amber-200 bg-amber-50 py-2">
      <Container className="mx-auto max-w-[1600px] px-4 text-sm text-amber-900 sm:px-5">
        Supabase is not configured. Copy <code className="rounded bg-amber-100 px-1">.env.example</code> to{' '}
        <code className="rounded bg-amber-100 px-1">.env</code> and set <code className="rounded bg-amber-100 px-1">VITE_SUPABASE_URL</code>{' '}
        + <code className="rounded bg-amber-100 px-1">VITE_SUPABASE_ANON_KEY</code>.
      </Container>
    </div>
  )
}

