/**
 * Creates two pre-confirmed test accounts (no email confirmation) for QA.
 * Requires the Service Role key (Dashboard → Project Settings → API) — never put this in the Vite client.
 *
 * Use on hosted Supabase (or whenever SQL cannot write to auth.*):
 *   npm run seed:test-users
 *
 * Local Supabase CLI already seeds the same emails/passwords from the database:
 *   supabase/seed.sql
 *   (runs after migrations on `supabase db reset` / first `supabase start`)
 *
 * Logins: peerlink.student@test.edu / peerlink.admin@test.edu — see supabase/seed.sql header
 *
 * Safe to re-run: updates existing users and profile/skills rows.
 */
import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { createClient } from '@supabase/supabase-js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')
const envPath = join(root, '.env')

/* Same passwords every run so you can log in in the app */
const TEST_STUDENT = {
  email: 'peerlink.student@test.edu',
  password: 'PeerLink-Student-Test2026!',
  fullName: 'Test Student',
  isAdmin: false,
  bio: 'I am a seeded test student for PeerLink.',
  teach: ['JavaScript', 'Calculus'],
  learn: ['React', 'SQL'],
}

const TEST_ADMIN = {
  email: 'peerlink.admin@test.edu',
  password: 'PeerLink-Admin-Test2026!',
  fullName: 'Test Admin',
  isAdmin: true,
  bio: 'I am a seeded admin for PeerLink.',
  teach: ['React', 'SQL'],
  learn: ['JavaScript', 'Calculus'],
}

function parseEnvLine(line) {
  const m = line.replace(/^\uFEFF/, '').match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/)
  if (!m) return null
  let v = m[2]
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
    v = v.slice(1, -1)
  }
  return { key: m[1], value: v.trim() }
}

function loadEnv() {
  const fromProcess = {
    url: process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL,
    serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
  }
  if (!existsSync(envPath)) {
    return fromProcess
  }
  const out = { url: fromProcess.url, serviceKey: fromProcess.serviceKey }
  for (const line of readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const t = line.trim()
    if (!t || t.startsWith('#')) continue
    const p = parseEnvLine(line)
    if (!p) continue
    if (p.key === 'VITE_SUPABASE_URL' || p.key === 'SUPABASE_URL') out.url = p.value
    if (p.key === 'SUPABASE_SERVICE_ROLE_KEY') out.serviceKey = p.value
  }
  if (!out.url) out.url = fromProcess.url
  if (!out.serviceKey) out.serviceKey = fromProcess.serviceKey
  return out
}

async function ensureUser(supabase, def) {
  const meta = {
    full_name: def.fullName,
    onboarded: true,
    bio: def.bio,
    teach_skills: def.teach,
    learn_skills: def.learn,
  }

  const { data: listData, error: listErr } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 })
  if (listErr) throw listErr
  const existing = listData?.users?.find((u) => u.email?.toLowerCase() === def.email.toLowerCase())

  let userId
  if (existing) {
    userId = existing.id
    const { error: uErr } = await supabase.auth.admin.updateUserById(userId, {
      password: def.password,
      email_confirm: true,
      user_metadata: { ...meta },
    })
    if (uErr) throw uErr
  } else {
    const { data, error: cErr } = await supabase.auth.admin.createUser({
      email: def.email,
      password: def.password,
      email_confirm: true,
      user_metadata: { ...meta },
    })
    if (cErr) throw cErr
    if (!data.user) throw new Error('createUser returned no user')
    userId = data.user.id
  }

  const { error: pErr } = await supabase.from('profiles').upsert(
    {
      id: userId,
      email: def.email,
      full_name: def.fullName,
      bio: def.bio,
      onboarded: true,
      is_admin: def.isAdmin,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' },
  )
  if (pErr) throw pErr

  const { error: dErr } = await supabase.from('user_skills').delete().eq('user_id', userId)
  if (dErr && dErr.code !== '42P01') throw dErr

  const rows = [
    ...def.teach.map((skill) => ({ user_id: userId, skill, kind: 'teach' })),
    ...def.learn.map((skill) => ({ user_id: userId, skill, kind: 'learn' })),
  ]
  if (rows.length) {
    const { error: iErr } = await supabase.from('user_skills').insert(rows)
    if (iErr) throw iErr
  }

  return { id: userId, email: def.email }
}

const { url, serviceKey } = loadEnv()

if (!url || !serviceKey) {
  const miss = []
  if (!url) miss.push('VITE_SUPABASE_URL (or SUPABASE_URL)')
  if (!serviceKey) {
    miss.push('SUPABASE_SERVICE_ROLE_KEY  ← this is what creates auth users in the database')
  }
  console.error(
    [
      'Missing env (needed for hosted Supabase; seed.sql does not run in the cloud):',
      '  ' + miss.join(' and '),
      '',
      'In Supabase Dashboard: Project Settings → API → copy Project URL and service_role (secret).',
      'In .env (next to package.json) add, for example:',
      '  VITE_SUPABASE_URL="https://YOUR_REF.supabase.co"',
      '  SUPABASE_SERVICE_ROLE_KEY="eyJ...long...jwt"',
      '',
      'Then: npm run seed:test-users',
      '',
      'If you will not use the service key: create the two users under Authentication, then run',
      '  supabase/sync_test_users_in_dashboard.sql',
      'in the SQL editor (it only syncs public.profiles and user_skills).',
    ].join('\n'),
  )
  process.exit(1)
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
})

try {
  const a = await ensureUser(supabase, TEST_STUDENT)
  const b = await ensureUser(supabase, TEST_ADMIN)
  console.log(
    [
      'Done. Use these in Login (both emails end with @test.edu so Register validation passes if you re-signup):',
      '',
      '  STUDENT',
      `    ${TEST_STUDENT.email}`,
      `    ${TEST_STUDENT.password}`,
      '',
      '  ADMIN (use Admin in app nav; also open /admin)',
      `    ${TEST_ADMIN.email}`,
      `    ${TEST_ADMIN.password}`,
      '',
      'User ids:',
      `    student: ${a.id}`,
      `    admin:   ${b.id}`,
      '',
      'Teach/Learn are complementary so the two users should appear as matches after onboarding data loads.',
    ].join('\n'),
  )
} catch (e) {
  console.error(e instanceof Error ? e.message : e)
  process.exit(1)
}
