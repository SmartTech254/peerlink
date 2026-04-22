import { requireSupabase } from './supabaseClient'

export async function fetchAdminStats() {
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
  const supabase = requireSupabase()
  const { data, error } = await supabase.from('user_skills').select('skill, kind').order('skill')
  if (error) {
    if ((error as { code?: string }).code === '42P01') return []
    throw error
  }
  return (data ?? []) as { skill: string; kind: 'teach' | 'learn' }[]
}
