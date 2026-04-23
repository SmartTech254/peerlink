import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { clsx } from 'clsx'
import { useAuth } from '../../../hooks/useAuth'
import {
  assertIsAdmin,
  adminAddUserSkill,
  adminDeleteAuthUser,
  adminRemoveUserSkillByRowId,
  adminSendPasswordResetEmail,
  listUserSkillsForUser,
  updateProfileAsAdmin,
} from '../../../services/admin'
import { fetchProfileRow } from '../../../services/profile'
import type { PeerProfile } from '../../../types/peerlink'
import { AdminPageHeader, AdminPageLayout, AdminAlert, AdminTableCard, AdminLoadingLine } from '../../../components/admin/AdminChrome'
import { Input } from '../../../components/ui/Input'
import { Label } from '../../../components/ui/Label'

type SkillRow = { id: string; skill: string; kind: 'teach' | 'learn' }

export function AdminUserDetailPage() {
  const { userId } = useParams<{ userId: string }>()
  const navigate = useNavigate()
  const auth = useAuth()
  const me = auth.status === 'signed_in' ? auth.user.id : null
  const isSelf = Boolean(userId && me && userId === me)

  const [profile, setProfile] = useState<PeerProfile | null>(null)
  const [skills, setSkills] = useState<SkillRow[]>([])
  const [err, setErr] = useState<string | null>(null)
  const [okMsg, setOkMsg] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [bio, setBio] = useState('')
  const [onboarded, setOnboarded] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [savingProfile, setSavingProfile] = useState(false)

  const [newSkill, setNewSkill] = useState('')
  const [newKind, setNewKind] = useState<'teach' | 'learn'>('teach')
  const [skillBusy, setSkillBusy] = useState(false)

  const [resetBusy, setResetBusy] = useState(false)
  const [deleteBusy, setDeleteBusy] = useState(false)

  const load = useCallback(async () => {
    if (!userId) return
    setErr(null)
    await assertIsAdmin()
    const [p, sk] = await Promise.all([fetchProfileRow(userId), listUserSkillsForUser(userId)])
    if (!p) {
      setProfile(null)
      setSkills([])
      setErr('User profile not found.')
      return
    }
    setProfile(p)
    setSkills(sk)
    setFullName(p.full_name ?? '')
    setEmail(p.email ?? '')
    setBio(p.bio ?? '')
    setOnboarded(p.onboarded)
    setIsAdmin(p.is_admin)
  }, [userId])

  useEffect(() => {
    if (!userId) return
    let c = true
    setLoading(true)
    void (async () => {
      try {
        await load()
      } catch (e) {
        if (c) setErr(e instanceof Error ? e.message : 'Could not load user')
      } finally {
        if (c) setLoading(false)
      }
    })()
    return () => {
      c = false
    }
  }, [userId, load])

  const flashOk = (msg: string) => {
    setOkMsg(msg)
    setTimeout(() => setOkMsg(null), 5000)
  }

  const saveProfile = async () => {
    if (!userId || !profile) return
    setSavingProfile(true)
    setErr(null)
    try {
      const patch: Parameters<typeof updateProfileAsAdmin>[1] = {
        full_name: fullName || null,
        email: email || null,
        bio,
        onboarded,
      }
      if (!isSelf) {
        patch.is_admin = isAdmin
      }
      await updateProfileAsAdmin(userId, patch)
      await load()
      flashOk('Profile saved.')
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Save failed')
    } finally {
      setSavingProfile(false)
    }
  }

  const removeSkill = async (row: SkillRow) => {
    if (!userId) return
    if (!window.confirm(`Remove “${row.skill}” (${row.kind}) for this user?`)) return
    setSkillBusy(true)
    setErr(null)
    try {
      await adminRemoveUserSkillByRowId(row.id)
      setSkills((prev) => prev.filter((s) => s.id !== row.id))
      flashOk('Skill removed.')
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not remove skill')
    } finally {
      setSkillBusy(false)
    }
  }

  const addSkill = async () => {
    if (!userId) return
    setSkillBusy(true)
    setErr(null)
    try {
      await adminAddUserSkill(userId, newSkill, newKind)
      setNewSkill('')
      const sk = await listUserSkillsForUser(userId)
      setSkills(sk)
      flashOk('Skill added.')
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not add skill')
    } finally {
      setSkillBusy(false)
    }
  }

  const sendPasswordReset = async () => {
    if (!email.trim()) {
      setErr('Set a profile email first, or ask the user to add one in the app.')
      return
    }
    setResetBusy(true)
    setErr(null)
    try {
      await adminSendPasswordResetEmail(email)
      flashOk('Password reset email was sent to the address on file (if the account exists in Supabase Auth).')
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not send reset email')
    } finally {
      setResetBusy(false)
    }
  }

  const deleteUser = async () => {
    if (!userId || !profile) return
    if (isSelf) return
    if (!window.confirm('Permanently delete this user and their related data? This cannot be undone.')) return
    const typed = window.prompt('Type the user email to confirm:')
    if (typed !== (profile.email ?? '')) {
      if (typed !== null) setErr('Email did not match. Deletion cancelled.')
      return
    }
    setDeleteBusy(true)
    setErr(null)
    try {
      await adminDeleteAuthUser(userId)
      navigate('/admin/users', { replace: true })
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Delete failed')
    } finally {
      setDeleteBusy(false)
    }
  }

  return (
    <AdminPageLayout theme="dark">
      <div className="mb-4">
        <Link
          to="/admin/users"
          className="text-sm font-semibold text-amber-300 transition hover:text-amber-200"
        >
          ← Back to users
        </Link>
      </div>
      <AdminPageHeader
        theme="dark"
        title="Manage user"
        description="Update profile, manage skills, send a password reset, or remove the account. Login passwords are never stored in readable form in the database."
      />
      {okMsg ? (
        <AdminAlert theme="dark">
          <span className="text-emerald-200">{okMsg}</span>
        </AdminAlert>
      ) : null}
      {err ? <AdminAlert theme="dark">{err}</AdminAlert> : null}
      {loading ? <AdminLoadingLine theme="dark" /> : null}
      {profile && !loading ? (
        <div className="space-y-8">
          <AdminTableCard theme="dark">
            <div className="p-5">
              <h2 className="text-sm font-semibold text-white">Profile</h2>
              <p className="mt-1 text-xs text-slate-400">Changes apply to the public.profiles row (admin RLS policy).</p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="ad-full" className="text-slate-200">
                    Full name
                  </Label>
                  <Input
                    id="ad-full"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="mt-1.5 border-0 bg-slate-800 text-slate-50 ring-1 ring-slate-500/80 placeholder:text-slate-500"
                    autoComplete="off"
                  />
                </div>
                <div>
                  <Label htmlFor="ad-email" className="text-slate-200">
                    Email (profile)
                  </Label>
                  <Input
                    id="ad-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1.5 border-0 bg-slate-800 text-slate-50 ring-1 ring-slate-500/80 placeholder:text-slate-500"
                    autoComplete="off"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="ad-bio" className="text-slate-200">
                    Bio
                  </Label>
                  <textarea
                    id="ad-bio"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    rows={3}
                    className="mt-1.5 w-full rounded-xl border-0 bg-slate-800 px-3 py-2 text-sm text-slate-50 ring-1 ring-slate-500/80 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400/50"
                  />
                </div>
                <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-300">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-slate-600 bg-slate-800"
                    checked={onboarded}
                    onChange={(e) => setOnboarded(e.target.checked)}
                  />
                  Onboarded
                </label>
                {isSelf ? (
                  <div className="text-sm text-slate-300">
                    Admin access: {profile.is_admin ? 'Yes' : 'No'}
                    <span className="mt-1 block text-xs text-slate-400">Another admin can change this flag from your user record when needed.</span>
                  </div>
                ) : (
                  <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-300">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-slate-600 bg-slate-800"
                      checked={isAdmin}
                      onChange={(e) => setIsAdmin(e.target.checked)}
                    />
                    Admin
                  </label>
                )}
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void saveProfile()}
                  disabled={savingProfile}
                  className="rounded-lg bg-amber-500/25 px-4 py-2 text-sm font-semibold text-amber-50 ring-1 ring-amber-400/45 transition hover:bg-amber-500/35 disabled:opacity-50"
                >
                  {savingProfile ? 'Saving…' : 'Save profile'}
                </button>
                <Link
                  to={`/users/${profile.id}`}
                  className="rounded-lg border border-slate-500/70 bg-slate-800/50 px-4 py-2 text-sm font-medium text-slate-100 transition hover:bg-slate-800"
                >
                  Public profile
                </Link>
              </div>
            </div>
          </AdminTableCard>

          <AdminTableCard theme="dark">
            <div className="p-5">
              <h2 className="text-sm font-semibold text-white">Account & password</h2>
              <p className="mt-2 text-sm text-slate-300">
                Passwords are hashed by Supabase Auth. There is no way to display the current password. Use a reset so the
                user can choose a new one from their email.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void sendPasswordReset()}
                  disabled={resetBusy || !email.trim()}
                  className="rounded-lg border border-sky-400/40 bg-sky-500/15 px-4 py-2 text-sm font-semibold text-sky-100 transition hover:bg-sky-500/25 disabled:opacity-50"
                >
                  {resetBusy ? 'Sending…' : 'Send password reset email'}
                </button>
              </div>
            </div>
          </AdminTableCard>

          <div>
            <h2 className="text-sm font-semibold text-white">Skills</h2>
            <p className="mt-1 text-xs text-slate-400">Add or remove user_skills rows. Unique per user, skill, and kind.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {skills.length ? (
                skills.map((r) => (
                  <span
                    key={r.id}
                    className={clsx(
                      'inline-flex items-center gap-1.5 rounded-full pl-2.5 pr-1 py-1 text-xs font-medium ring-1',
                      r.kind === 'teach'
                        ? 'bg-violet-500/25 text-violet-100 ring-violet-400/40'
                        : 'bg-sky-500/25 text-sky-100 ring-sky-400/40',
                    )}
                  >
                    {r.kind} · {r.skill}
                    <button
                      type="button"
                      disabled={skillBusy}
                      onClick={() => void removeSkill(r)}
                      className="rounded-md px-1.5 py-0.5 text-[10px] text-slate-300 hover:bg-red-500/20 hover:text-red-200"
                      aria-label={`Remove ${r.skill}`}
                    >
                      Remove
                    </button>
                  </span>
                ))
              ) : (
                <p className="text-sm text-slate-400">No skills for this user.</p>
              )}
            </div>
            <div className="mt-4 flex flex-wrap items-end gap-2">
              <div className="min-w-[180px] flex-1">
                <Label className="text-slate-200">Add skill</Label>
                <Input
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  placeholder="e.g. TypeScript"
                  className="mt-1.5 border-0 bg-slate-800 text-slate-50 ring-1 ring-slate-500/80"
                />
              </div>
              <div>
                <Label className="text-slate-200">Kind</Label>
                <select
                  value={newKind}
                  onChange={(e) => setNewKind(e.target.value as 'teach' | 'learn')}
                  className="mt-1.5 h-11 rounded-xl border-0 bg-slate-800 px-3 text-sm text-slate-100 ring-1 ring-slate-500/80"
                >
                  <option value="teach">teach</option>
                  <option value="learn">learn</option>
                </select>
              </div>
              <button
                type="button"
                onClick={() => void addSkill()}
                disabled={skillBusy || !newSkill.trim()}
                className="h-11 rounded-lg bg-slate-800 px-4 text-sm font-semibold text-slate-100 ring-1 ring-slate-500/80 hover:bg-slate-700 disabled:opacity-50"
              >
                Add
              </button>
            </div>
          </div>

          {!isSelf ? (
            <div className="rounded-[1.25rem] border border-red-500/40 bg-red-950/35 p-5 ring-1 ring-red-500/30">
              <h2 className="text-sm font-semibold text-red-100">Danger zone</h2>
              <p className="mt-1 text-sm text-red-200/90">
                Deletes the Supabase auth user and cascades their profile, skills, and related data where foreign keys
                require it. Requires the <code className="text-red-200/80">admin_delete_auth_user</code> migration.
              </p>
              <button
                type="button"
                onClick={() => void deleteUser()}
                disabled={deleteBusy}
                className="mt-4 rounded-lg border border-red-500/50 bg-red-500/10 px-4 py-2 text-sm font-semibold text-red-100 transition hover:bg-red-500/20 disabled:opacity-50"
              >
                {deleteBusy ? 'Deleting…' : 'Delete user account'}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </AdminPageLayout>
  )
}
