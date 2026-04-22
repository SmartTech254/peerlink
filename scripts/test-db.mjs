import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { createClient } from '@supabase/supabase-js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')
const envPath = join(root, '.env')

function loadEnv() {
  if (!existsSync(envPath)) {
    return { url: process.env.VITE_SUPABASE_URL, key: process.env.VITE_SUPABASE_ANON_KEY }
  }
  const raw = readFileSync(envPath, 'utf8')
  let url
  let key
  for (const line of raw.split('\n')) {
    const u = line.match(/^\s*VITE_SUPABASE_URL\s*=\s*"?(.+?)"?\s*$/)
    const k = line.match(/^\s*VITE_SUPABASE_ANON_KEY\s*=\s*"?(.+?)"?\s*$/)
    if (u) url = u[1].replace(/^['"]|['"]$/g, '')
    if (k) key = k[1].replace(/^['"]|['"]$/g, '')
  }
  return { url, key: key ?? process.env.VITE_SUPABASE_ANON_KEY }
}

const { url, key } = loadEnv()
if (!url || !key) {
  console.log(
    JSON.stringify(
      { ok: false, step: 'env', message: 'Missing .env (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) or set env vars.' },
      null,
      2,
    ),
  )
  process.exit(1)
}

const supabase = createClient(url, key)
const host = (() => {
  try {
    return new URL(url).host
  } catch {
    return 'invalid'
  }
})()

const t = await supabase.from('profiles').select('id', { count: 'exact', head: true })
if (t.error) {
  const code = t.error?.code
  const message = t.error?.message ?? 'unknown'
  const hint =
    code === 'PGRST116' || code === '42P01' || /relation|does not exist/i.test(message)
      ? 'Run the SQL migration in Supabase (MCP apply_migration or SQL editor).'
      : undefined
  console.log(
    JSON.stringify(
      { ok: false, step: 'query_profiles', supabaseProject: host, code, message, hint },
      null,
      2,
    ),
  )
  process.exit(1)
}

console.log(
  JSON.stringify(
    { ok: true, supabaseProject: host, profilesRowCount: t.count, message: 'PeerLink DB is reachable; profiles table exists.' },
    null,
    2,
  ),
)
