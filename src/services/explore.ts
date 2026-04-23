import { requireSupabase } from './supabaseClient'

export type SkillStat = { name: string; usage_count: number }

export async function listSkillStats(): Promise<SkillStat[]> {
  const supabase = requireSupabase()
  const { data, error } = await supabase.rpc('list_skills')
  if (error) {
    if ((error as { code?: string }).code === '42883') return []
    throw error
  }
  return (data ?? []) as SkillStat[]
}

export function filterSkillStats(items: SkillStat[], query: string, category?: string) {
  const q = query.trim().toLowerCase()
  return items.filter((row) => {
    if (q && !row.name.toLowerCase().includes(q)) return false
    if (category && category !== 'all') {
      const t = row.name.toLowerCase()
      if (category === 'tech' && !/js|ts|code|data|ai|dev|web|py|java/.test(t)) return false
      if (category === 'academics' && !/math|calc|stat|phys|bio|chem|econ|essay|study/.test(t)) return false
    }
    return true
  })
}

export type PeerTeachingSkill = {
  userId: string
  fullName: string | null
  bio: string
  avatarUrl: string | null
  skill: string
}

/** Onboarded peers who list this skill as **teach** (case-insensitive name match). Excludes current user. */
export async function fetchPeersWhoTeachSkill(skillName: string): Promise<PeerTeachingSkill[]> {
  const supabase = requireSupabase()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not signed in')
  const raw = skillName.trim()
  if (!raw) return []

  const { data: rows, error } = await supabase
    .from('user_skills')
    .select('user_id, skill')
    .eq('kind', 'teach')
    .neq('user_id', user.id)
  if (error) throw error

  const want = raw.toLowerCase()
  const matched = (rows ?? []).filter(
    (r: { user_id: string; skill: string }) => r.skill.trim().toLowerCase() === want,
  )
  const ids = [...new Set(matched.map((r) => r.user_id))]
  if (!ids.length) return []

  const { data: profs, error: pErr } = await supabase
    .from('profiles')
    .select('id, full_name, bio, avatar_url, onboarded')
    .in('id', ids)
  if (pErr) throw pErr

  const byId = new Map(
    (profs ?? []).map((p: { id: string; full_name: string | null; bio: string; avatar_url: string | null; onboarded: boolean }) => [
      p.id,
      p,
    ]),
  )

  const seen = new Set<string>()
  const out: PeerTeachingSkill[] = []
  for (const r of matched) {
    const p = byId.get(r.user_id) as
      | { id: string; full_name: string | null; bio: string; avatar_url: string | null; onboarded: boolean }
      | undefined
    if (!p || !p.onboarded) continue
    if (seen.has(r.user_id)) continue
    seen.add(r.user_id)
    out.push({
      userId: r.user_id,
      fullName: p.full_name,
      bio: p.bio || '',
      avatarUrl: p.avatar_url,
      skill: r.skill,
    })
  }
  return out
}
