import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AppLayout } from './components/layout/AppLayout'
import { PeerlinkAppShell } from './components/layout/PeerlinkAppShell'
import { AdminLayout } from './components/layout/AdminLayout'
import { useAuth } from './hooks/useAuth'
import { HelpPage } from './pages/public/HelpPage'
import { PrivacyPage } from './pages/public/PrivacyPage'
import { TermsPage } from './pages/public/TermsPage'
import { LandingPage } from './pages/LandingPage'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'
import { ForgotPasswordPage } from './pages/ForgotPasswordPage'
import { DashboardPage } from './pages/DashboardPage'
import { AuthGuard } from './components/layout/AuthGuard'
import { NotFoundPage } from './pages/NotFoundPage'
import { OnboardingPageWrapper } from './components/layout/OnboardingPageWrapper'
import { OnboardingCompleteGuard } from './components/layout/OnboardingCompleteGuard'
import { ExplorePage } from './pages/app/ExplorePage'
import { SkillTeachersPage } from './pages/app/SkillTeachersPage'
import { MatchesPage } from './pages/app/MatchesPage'
import { MessagesPage } from './pages/app/MessagesPage'
import { SessionsPage } from './pages/app/SessionsPage'
import { FeedbackPage } from './pages/app/FeedbackPage'
import { NotificationsPage } from './pages/app/NotificationsPage'
import { ProfilePage } from './pages/app/ProfilePage'
import { SettingsPage } from './pages/app/SettingsPage'
import { UserPublicPage } from './pages/app/UserPublicPage'
import { AdminDashboardPage } from './pages/app/admin/AdminDashboardPage'
import { AdminUsersPage } from './pages/app/admin/AdminUsersPage'
import { AdminUserDetailPage } from './pages/app/admin/AdminUserDetailPage'
import { AdminSkillsPage } from './pages/app/admin/AdminSkillsPage'
import { AdminReportsPage } from './pages/app/admin/AdminReportsPage'
import { AdminSessionsPage } from './pages/app/admin/AdminSessionsPage'
import { BookSessionPage } from './pages/app/BookSessionPage'
import { CommunityPage } from './pages/app/CommunityPage'

export default function App() {
  const auth = useAuth()

  return (
    <BrowserRouter>
      <AppLayout user={auth.status === 'signed_in' ? auth.user : null}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/help" element={<HelpPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />

          <Route element={<AuthGuard />}>
            <Route path="/onboarding" element={<OnboardingPageWrapper />} />
            <Route element={<OnboardingCompleteGuard />}>
              <Route element={<PeerlinkAppShell />}>
                <Route path="/users/:id" element={<UserPublicPage />} />
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/explore" element={<ExplorePage />} />
                <Route path="/explore/teachers" element={<SkillTeachersPage />} />
                <Route path="/matches" element={<MatchesPage />} />
                <Route path="/messages" element={<MessagesPage />} />
                <Route path="/sessions" element={<SessionsPage />} />
                <Route path="/sessions/book" element={<BookSessionPage />} />
                <Route path="/community" element={<CommunityPage />} />
                <Route path="/feedback" element={<FeedbackPage />} />
                <Route path="/notifications" element={<NotificationsPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Route>
              <Route path="admin" element={<AdminLayout />}>
                <Route index element={<AdminDashboardPage />} />
                <Route path="users" element={<AdminUsersPage />} />
                <Route path="users/:userId" element={<AdminUserDetailPage />} />
                <Route path="skills" element={<AdminSkillsPage />} />
                <Route path="sessions" element={<AdminSessionsPage />} />
                <Route path="reports" element={<AdminReportsPage />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AppLayout>
    </BrowserRouter>
  )
}
