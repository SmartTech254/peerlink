import { requireSupabase } from './supabaseClient'
import type { PeerProfile } from '../types/peerlink'

export async function fetchProfileRow(userId: string): Promise<PeerProfile | null> {
  const supabase = requireSupabase()
  const { data, error } = await supabase
    .from('profiles')
    .select('id,full_name,email,bio,avatar_url,onboarded,is_admin,created_at,updated_at')
    .eq('id', userId)
    .maybeSingle()
  if (error) {
    if (error.code === 'PGRST116' || (error as { code?: string }).code === '42P01') return null
    throw error
  }
  if (!data) return null
  return data as unknown as PeerProfile
}

export async function upsertLocalProfile(
  userId: string,
  input: { fullName?: string | null; email?: string | null; bio?: string; avatarUrl?: string | null; onboarded?: boolean },
) {
  const supabase = requireSupabase()
  const row: Record<string, unknown> = {
    id: userId,
    updated_at: new Date().toISOString(),
  }
  if (input.fullName !== undefined) row.full_name = input.fullName
  if (input.email !== undefined) row.email = input.email
  if (input.bio !== undefined) row.bio = input.bio
  if (input.avatarUrl !== undefined) row.avatar_url = input.avatarUrl
  if (input.onboarded !== undefined) row.onboarded = input.onboarded
  const { error } = await supabase.from('profiles').upsert(row, { onConflict: 'id' })
  if (error) {
    if ((error as { code?: string }).code === '42P01') return
    throw error
  }
}

export async function setUserSkills(userId: string, teach: string[], learn: string[]) {
  const supabase = requireSupabase()
  const { error: dErr } = await supabase.from('user_skills').delete().eq('user_id', userId)
  if (dErr && (dErr as { code?: string }).code !== '42P01') throw dErr
  const rows = [
    ...teach.map((s) => ({ user_id: userId, skill: s, kind: 'teach' as const })),
    ...learn.map((s) => ({ user_id: userId, skill: s, kind: 'learn' as const })),
  ]
  if (!rows.length) return
  const { error: iErr } = await supabase.from('user_skills').insert(rows)
  if (iErr) {
    if ((iErr as { code?: string }).code === '42P01') return
    throw iErr
  }
}

export async function completeOnboarding(input: { bio: string; teachSkills: string[]; learnSkills: string[] }) {
  const supabase = requireSupabase()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not signed in')
  const fullName = (user.user_metadata?.full_name as string | undefined) ?? null

  const { error: profileErr } = await supabase.from('profiles').upsert(
    {
      id: user.id,
      email: user.email,
      full_name: fullName,
      bio: input.bio,
      onboarded: true,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' },
  )
  if (profileErr) throw new Error(`Could not save profile: ${profileErr.message}`)

  await setUserSkills(user.id, input.teachSkills, input.learnSkills)

  const { data: authRes, error: authError } = await supabase.auth.updateUser({
    data: {
      onboarded: true,
      bio: input.bio,
      teach_skills: input.teachSkills,
      learn_skills: input.learnSkills,
    },
  })
  if (authError) {
    throw new Error(
      `Profile is saved, but session metadata did not update: ${authError.message}. Try refreshing the page.`,
    )
  }
  await supabase.auth.refreshSession()
  return authRes
}

export async function updateMyProfile(input: { bio?: string; avatarUrl?: string | null }) {
  const supabase = requireSupabase()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not signed in')
  const nextMeta: Record<string, unknown> = { ...user.user_metadata }
  if (input.bio !== undefined) nextMeta.bio = input.bio
  if (input.avatarUrl !== undefined) nextMeta.avatar_url = input.avatarUrl
  const { data, error } = await supabase.auth.updateUser({ data: nextMeta as Record<string, string | boolean> })
  if (error) throw error

  if (input.bio !== undefined || input.avatarUrl !== undefined) {
    const { data: row } = await supabase.from('profiles').select('onboarded').eq('id', user.id).maybeSingle()
    const onboarded = (row as { onboarded?: boolean } | null)?.onboarded ?? Boolean(user.user_metadata?.onboarded)

    const { error: upErr } = await supabase.from('profiles').upsert(
      {
        id: user.id,
        email: user.email,
        full_name: (user.user_metadata?.full_name as string | undefined) ?? null,
        bio: (input.bio !== undefined ? input.bio : (user.user_metadata?.bio as string | undefined)) ?? '',
        avatar_url: input.avatarUrl === undefined ? ((user.user_metadata?.avatar_url as string | undefined) ?? null) : input.avatarUrl,
        onboarded,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' },
    )
    if (upErr) throw new Error(`Database profile sync failed: ${upErr.message}`)
  }
  return data
}

export async function fetchNameMapForIds(ids: string[]): Promise<Record<string, string>> {
  const unique = [...new Set(ids.filter(Boolean))]
  if (!unique.length) return {}
  const supabase = requireSupabase()
  const { data, error } = await supabase.from('profiles').select('id, full_name, email').in('id', unique)
  if (error) {
    if ((error as { code?: string }).code === '42P01') return {}
    throw error
  }
  const m: Record<string, string> = {}
  for (const row of data ?? []) {
    const r = row as { id: string; full_name: string | null; email: string | null }
    m[r.id] = (r.full_name || r.email || 'Peer').trim() || 'Peer'
  }
  return m
}

export async function fetchUserSkills(userId: string) {
  const supabase = requireSupabase()
  const { data, error } = await supabase.from('user_skills').select('skill, kind').eq('user_id', userId)
  if (error) {
    if ((error as { code?: string }).code === '42P01') return { teach: [] as string[], learn: [] as string[] }
    throw error
  }
  const rows = (data ?? []) as { skill: string; kind: 'teach' | 'learn' }[]
  return {
    teach: rows.filter((r) => r.kind === 'teach').map((r) => r.skill),
    learn: rows.filter((r) => r.kind === 'learn').map((r) => r.skill),
  }
}

export async function updateMySkills(teach: string[], learn: string[]) {
  const supabase = requireSupabase()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not signed in')
  const { data, error } = await supabase.auth.updateUser({
    data: { teach_skills: teach, learn_skills: learn } as never,
  })
  if (error) throw error
  await setUserSkills(user.id, teach, learn)
  await supabase.auth.refreshSession()
  return data
}

