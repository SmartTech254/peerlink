import { requireSupabase } from './supabaseClient'

/** Throws if the signed-in user is not an admin (checks `profiles.is_admin`). */
export async function assertIsAdmin() {
  const supabase = requireSupabase()
  const {
    data: { user },
    error: userErr,
  } = await supabase.auth.getUser()
  if (userErr) throw userErr
  if (!user) {
    const e = new Error('Not authenticated') as Error & { code?: string }
    e.code = 'NOT_AUTH'
    throw e
  }
  const { data, error } = await supabase.from('profiles').select('is_admin').eq('id', user.id).maybeSingle()
  if (error) throw error
  if (data?.is_admin !== true) {
    const e = new Error('Admin access required') as Error & { code?: string }
    e.code = 'FORBIDDEN'
    throw e
  }
}

export async function fetchAdminStats() {
  await assertIsAdmin()
  const supabase = requireSupabase()
  const { count: users, error: uErr } = await supabase.from('profiles').select('*', { count: 'exact', head: true })
  if (uErr) {
    if ((uErr as { code?: string }).code === '42P01') {
      return { users: 0, sessions: 0, skills: 0 }
    }
    throw uErr
  }
  const { count: sessions, error: sErr } = await supabase.from('sessions').select('*', { count: 'exact', head: true })
  if (sErr) return { users: users ?? 0, sessions: 0, skills: 0 }
  const { data: sk, error: kErr } = await supabase.from('user_skills').select('skill')
  if (kErr) return { users: users ?? 0, sessions: sessions ?? 0, skills: 0 }
  const set = new Set((sk as { skill: string }[] | null)?.map((r) => r.skill.toLowerCase()) ?? [])
  return { users: users ?? 0, sessions: sessions ?? 0, skills: set.size }
}

export async function listUsers() {
  await assertIsAdmin()
  const supabase = requireSupabase()
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, email, onboarded, is_admin, created_at')
    .order('created_at', { ascending: false })
    .limit(200)
  if (error) {
    if ((error as { code?: string }).code === '42P01') return []
    throw error
  }
  return (data ?? []) as {
    id: string
    full_name: string | null
    email: string | null
    onboarded: boolean
    is_admin: boolean
    created_at: string
  }[]
}

export async function listAllUserSkills() {
  await assertIsAdmin()
  const supabase = requireSupabase()
  const { data, error } = await supabase.from('user_skills').select('skill, kind').order('skill')
  if (error) {
    if ((error as { code?: string }).code === '42P01') return []
    throw error
  }
  return (data ?? []) as { skill: string; kind: 'teach' | 'learn' }[]
}

export async function listUserSkillsForUser(userId: string) {
  await assertIsAdmin()
  const supabase = requireSupabase()
  const { data, error } = await supabase
    .from('user_skills')
    .select('id, skill, kind')
    .eq('user_id', userId)
    .order('skill')
  if (error) {
    if ((error as { code?: string }).code === '42P01') return []
    throw error
  }
  return (data ?? []) as { id: string; skill: string; kind: 'teach' | 'learn' }[]
}

export type AdminProfilePatch = {
  full_name?: string | null
  email?: string | null
  bio?: string
  onboarded?: boolean
  is_admin?: boolean
}

/** Updates `profiles` for any user. Requires RLS `profiles_admin_update`. */
export async function updateProfileAsAdmin(userId: string, patch: AdminProfilePatch) {
  await assertIsAdmin()
  const supabase = requireSupabase()
  const row: Record<string, unknown> = { updated_at: new Date().toISOString() }
  if (patch.full_name !== undefined) row.full_name = patch.full_name
  if (patch.email !== undefined) row.email = patch.email
  if (patch.bio !== undefined) row.bio = patch.bio
  if (patch.onboarded !== undefined) row.onboarded = patch.onboarded
  if (patch.is_admin !== undefined) row.is_admin = patch.is_admin
  const { error } = await supabase.from('profiles').update(row).eq('id', userId)
  if (error) throw error
}

export async function adminRemoveUserSkillByRowId(rowId: string) {
  await assertIsAdmin()
  const supabase = requireSupabase()
  const { error } = await supabase.from('user_skills').delete().eq('id', rowId)
  if (error) throw error
}

export async function adminAddUserSkill(userId: string, skill: string, kind: 'teach' | 'learn') {
  const s = skill.trim()
  if (!s) throw new Error('Skill name is required')
  await assertIsAdmin()
  const supabase = requireSupabase()
  const { error } = await supabase.from('user_skills').insert({ user_id: userId, skill: s, kind })
  if (error) throw error
}

/**
 * Permanently removes the auth user and cascades app data. Requires RPC `admin_delete_auth_user` (service migration).
 * Cannot run from the client without that migration and grants.
 */
export async function adminDeleteAuthUser(targetUserId: string) {
  await assertIsAdmin()
  const supabase = requireSupabase()
  const { error } = await supabase.rpc('admin_delete_auth_user' as never, { p_target_id: targetUserId } as never)
  if (error) {
    if ((error as { code?: string }).code === '42883' || (error as { message?: string }).message?.includes('does not exist')) {
      throw new Error('Apply the latest Supabase migration: admin_delete_auth_user must exist on the server.')
    }
    throw error
  }
}

/** Deletes all `user_skills` rows where skill matches case-insensitively. Returns rows removed. */
export async function adminDeleteSkillEverywhere(skillName: string) {
  await assertIsAdmin()
  const supabase = requireSupabase()
  const { data, error } = await supabase.rpc('admin_delete_skill_everywhere' as never, { p_skill: skillName } as never)
  if (error) {
    const er = error as { code?: string; message?: string }
    if (er.code === '42883' || er.message?.includes('does not exist')) {
      throw new Error('This project needs the admin_delete_skill_everywhere database migration applied.')
    }
    throw error
  }
  return Number(data ?? 0)
}

/**
 * Triggers Supabase "reset password" email. Passwords are never stored in plaintext and cannot be "shown".
 * The user will set a new password from the link.
 */
export async function adminSendPasswordResetEmail(email: string) {
  await assertIsAdmin()
  const cleaned = email?.trim()
  if (!cleaned) throw new Error('Add an email to this profile before sending a reset.')
  const supabase = requireSupabase()
  const redirectTo = typeof window !== 'undefined' ? `${window.location.origin}/settings` : undefined
  const { error } = await supabase.auth.resetPasswordForEmail(cleaned, redirectTo ? { redirectTo } : undefined)
  if (error) throw error
}

export type UserRowWithSkills = Awaited<ReturnType<typeof listUsers>>[number] & {
  teachSkills: string[]
  learnSkills: string[]
}

export async function listUsersWithSkillSummary(): Promise<UserRowWithSkills[]> {
  await assertIsAdmin()
  const users = await listUsers()
  const supabase = requireSupabase()
  const { data: all, error } = await supabase.from('user_skills').select('user_id, skill, kind')
  if (error) {
    if ((error as { code?: string }).code === '42P01') {
      return users.map((u) => ({ ...u, teachSkills: [], learnSkills: [] }))
    }
    throw error
  }
  const map = new Map<string, { teach: string[]; learn: string[] }>()
  for (const r of (all ?? []) as { user_id: string; skill: string; kind: 'teach' | 'learn' }[]) {
    if (!map.has(r.user_id)) map.set(r.user_id, { teach: [], learn: [] })
    const m = map.get(r.user_id)!
    if (r.kind === 'teach') m.teach.push(r.skill)
    else m.learn.push(r.skill)
  }
  return users.map((u) => ({
    ...u,
    teachSkills: map.get(u.id)?.teach ?? [],
    learnSkills: map.get(u.id)?.learn ?? [],
  }))
}

export type AdminSessionRow = {
  id: string
  host_id: string
  guest_id: string | null
  title: string | null
  start_at: string
  status: string
  created_at: string
  is_campus_event?: boolean
}

export async function listSessionsForAdmin(limit = 200): Promise<AdminSessionRow[]> {
  await assertIsAdmin()
  const supabase = requireSupabase()
  const { data, error } = await supabase
    .from('sessions')
    .select('id, host_id, guest_id, title, start_at, status, created_at, is_campus_event')
    .order('created_at', { ascending: false })
    .limit(limit)
  if (error) {
    if ((error as { code?: string }).code === '42P01') return []
    throw error
  }
  return (data ?? []) as AdminSessionRow[]
}

export type PopularSkill = { name: string; usageCount: number }

export async function listPopularSkillsFromRpc(limit = 30): Promise<PopularSkill[]> {
  await assertIsAdmin()
  const supabase = requireSupabase()
  const { data, error } = await supabase.rpc('list_skills' as never)
  if (error) {
    if ((error as { code?: string }).code === '42883' || (error as { code?: string }).code === '42P01') return []
    throw error
  }
  const rows = (data ?? []) as { name: string; usage_count: number }[]
  return rows.slice(0, limit).map((r) => ({ name: r.name, usageCount: Number(r.usage_count) }))
}

type ProfileMini = { id: string; full_name: string | null; email: string | null }

async function loadProfilesByIds(ids: string[]): Promise<Map<string, string>> {
  if (!ids.length) return new Map()
  const supabase = requireSupabase()
  const { data, error } = await supabase.from('profiles').select('id, full_name, email').in('id', ids)
  if (error) return new Map()
  const m = new Map<string, string>()
  for (const p of (data ?? []) as ProfileMini[]) {
    m.set(p.id, p.full_name || p.email || p.id.slice(0, 8))
  }
  return m
}

export type DashboardRecentUser = { id: string; full_name: string | null; email: string | null; created_at: string }
export type DashboardRecentSession = {
  id: string
  title: string | null
  start_at: string
  status: string
  hostLabel: string
  guestLabel: string
  created_at: string
}

export type AdminDashboardOverview = {
  stats: { users: number; sessions: number; skills: number }
  recentUsers: DashboardRecentUser[]
  recentSessions: DashboardRecentSession[]
}

export async function fetchAdminDashboardOverview(): Promise<AdminDashboardOverview> {
  const [stats, usersRecent, sessionRows] = await Promise.all([
    fetchAdminStats(),
    (async () => {
      await assertIsAdmin()
      const supabase = requireSupabase()
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, email, created_at')
        .order('created_at', { ascending: false })
        .limit(5)
      if (error) {
        if ((error as { code?: string }).code === '42P01') return []
        throw error
      }
      return (data ?? []) as DashboardRecentUser[]
    })(),
    (async () => {
      await assertIsAdmin()
      const supabase = requireSupabase()
      const { data, error } = await supabase
        .from('sessions')
        .select('id, host_id, guest_id, title, start_at, status, created_at, is_campus_event')
        .order('created_at', { ascending: false })
        .limit(5)
      if (error) {
        if ((error as { code?: string }).code === '42P01') return [] as AdminSessionRow[]
        throw error
      }
      return (data ?? []) as AdminSessionRow[]
    })(),
  ])

  const sessionRowsTyped = sessionRows as AdminSessionRow[]
  const needIds = [...new Set(sessionRowsTyped.flatMap((s) => [s.host_id, s.guest_id].filter(Boolean) as string[]))]
  const labelMap = await loadProfilesByIds(needIds)
  const recentSessions: DashboardRecentSession[] = sessionRowsTyped.map((s) => ({
    id: s.id,
    title: s.title,
    start_at: s.start_at,
    status: s.status,
    hostLabel: labelMap.get(s.host_id) ?? s.host_id.slice(0, 8),
    guestLabel: s.guest_id ? (labelMap.get(s.guest_id) ?? s.guest_id.slice(0, 8)) : '— (open)',
    created_at: s.created_at,
  }))

  return { stats, recentUsers: usersRecent, recentSessions }
}

/** Undirected match pairs: sum of get_user_matches row counts / 2 (capped user sample). */
export async function estimateGlobalMatchPairCount(userSample = 50): Promise<{ pairs: number; userSample: number; note: string }> {
  await assertIsAdmin()
  const supabase = requireSupabase()
  const { data: idRows, error: idErr } = await supabase.from('profiles').select('id').eq('onboarded', true).limit(userSample)
  if (idErr) {
    if ((idErr as { code?: string }).code === '42P01') return { pairs: 0, userSample: 0, note: 'No data' }
    throw idErr
  }
  const ids = ((idRows ?? []) as { id: string }[]).map((r) => r.id)
  if (!ids.length) return { pairs: 0, userSample: 0, note: 'No onboarded users' }

  let totalRows = 0
  for (const id of ids) {
    const { data, error } = await supabase.rpc('get_user_matches', { p_user_id: id } as never)
    if (error) continue
    totalRows += Array.isArray(data) ? data.length : 0
  }
  const pairs = Math.floor(totalRows / 2)
  return {
    pairs,
    userSample: ids.length,
    note: `Each peer pair is counted twice across users; estimate uses ${ids.length} onboarded user(s).`,
  }
}

export type ActiveUserRow = { userId: string; displayName: string; activityScore: number; skillRows: number; sessionsAsHost: number; sessionsAsGuest: number }

export async function fetchMostActiveUsers(limit = 8): Promise<ActiveUserRow[]> {
  await assertIsAdmin()
  const supabase = requireSupabase()
  const [usRes, sessRes, profilesRes] = await Promise.all([
    supabase.from('user_skills').select('user_id'),
    supabase.from('sessions').select('host_id, guest_id'),
    supabase.from('profiles').select('id, full_name, email'),
  ])
  if (usRes.error && (usRes.error as { code?: string }).code !== '42P01') throw usRes.error
  if (sessRes.error && (sessRes.error as { code?: string }).code !== '42P01') throw sessRes.error
  if (profilesRes.error && (profilesRes.error as { code?: string }).code !== '42P01') throw profilesRes.error

  const skillCount = new Map<string, number>()
  for (const r of (usRes.data ?? []) as { user_id: string }[]) {
    skillCount.set(r.user_id, (skillCount.get(r.user_id) ?? 0) + 1)
  }
  const hostC = new Map<string, number>()
  const guestC = new Map<string, number>()
  for (const s of (sessRes.data ?? []) as { host_id: string; guest_id: string | null }[]) {
    hostC.set(s.host_id, (hostC.get(s.host_id) ?? 0) + 1)
    if (s.guest_id) guestC.set(s.guest_id, (guestC.get(s.guest_id) ?? 0) + 1)
  }
  const allIds = new Set<string>([...skillCount.keys(), ...hostC.keys(), ...guestC.keys()])
  const names = new Map<string, string>()
  for (const p of (profilesRes.data ?? []) as { id: string; full_name: string | null; email: string | null }[]) {
    names.set(p.id, p.full_name || p.email || p.id.slice(0, 8))
  }
  const rows: ActiveUserRow[] = []
  for (const userId of allIds) {
    const skillRows = skillCount.get(userId) ?? 0
    const sessionsAsHost = hostC.get(userId) ?? 0
    const sessionsAsGuest = guestC.get(userId) ?? 0
    const activityScore = skillRows + sessionsAsHost * 2 + sessionsAsGuest * 2
    rows.push({
      userId,
      displayName: names.get(userId) ?? userId.slice(0, 8),
      activityScore,
      skillRows,
      sessionsAsHost,
      sessionsAsGuest,
    })
  }
  rows.sort((a, b) => b.activityScore - a.activityScore)
  return rows.slice(0, limit)
}

export type AdminReportBundle = {
  matchEstimate: Awaited<ReturnType<typeof estimateGlobalMatchPairCount>>
  popularSkills: PopularSkill[]
  mostActive: ActiveUserRow[]
}

export async function fetchAdminReportBundle(): Promise<AdminReportBundle> {
  const [matchEstimate, popularSkills, mostActive] = await Promise.all([
    estimateGlobalMatchPairCount(40),
    listPopularSkillsFromRpc(20),
    fetchMostActiveUsers(10),
  ])
  return { matchEstimate, popularSkills, mostActive }
}
