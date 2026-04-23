import type { User } from '@supabase/supabase-js'

export type PeerProfile = {
  id: string
  full_name: string | null
  email: string | null
  bio: string
  avatar_url: string | null
  onboarded: boolean
  is_admin: boolean
  created_at?: string
  updated_at?: string
}

export function profileFromUser(user: User): PeerProfile {
  return {
    id: user.id,
    full_name: (user.user_metadata?.full_name as string | undefined) ?? null,
    email: user.email ?? null,
    bio: (user.user_metadata?.bio as string | undefined) ?? '',
    avatar_url: (user.user_metadata?.avatar_url as string | undefined) ?? null,
    onboarded: Boolean(user.user_metadata?.onboarded),
    is_admin: false,
  }
}

export type MatchRow = {
  matched_user_id: string
  full_name: string | null
  bio: string
  avatar_url: string | null
  teach: string[] | null
  learn: string[] | null
  reason: string
}

export type SessionRow = {
  id: string
  host_id: string
  /** Null for open campus events where anyone can see / RSVP. */
  guest_id: string | null
  title: string | null
  start_at: string
  status: 'upcoming' | 'completed' | 'cancelled'
  created_at: string
  is_campus_event: boolean
}

export type NotificationRow = {
  id: string
  user_id: string
  type: string
  title: string
  body: string | null
  read: boolean
  link: string | null
  created_at: string
}
