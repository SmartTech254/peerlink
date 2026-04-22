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
