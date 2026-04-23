import { Navigate } from 'react-router-dom'
import { RequireAdmin } from '../auth/RequireAdmin'
import { supabaseConfigured } from '../../services/supabaseClient'
import { AdminAppShell } from './AdminAppShell'

export function AdminLayout() {
  if (!supabaseConfigured) {
    return <Navigate to="/settings" replace />
  }

  return (
    <RequireAdmin>
      <AdminAppShell />
    </RequireAdmin>
  )
}
