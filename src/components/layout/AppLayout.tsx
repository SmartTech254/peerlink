import { useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import type { User } from '@supabase/supabase-js'
import { SupabaseBanner } from './SupabaseBanner'
import { TopNav } from './TopNav'

export function AppLayout({ user, children }: { user: User | null; children: ReactNode }) {
  const { pathname } = useLocation()
  const hideStudentChrome = pathname.startsWith('/admin')

  return (
    <>
      <SupabaseBanner />
      {!hideStudentChrome && <TopNav user={user} />}
      {children}
    </>
  )
}
