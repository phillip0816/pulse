import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router'
import { AuthProvider, isOnboarded, useAuth } from './auth/AuthProvider'
import { TabBar } from './components/TabBar'
import { ErrorBoundary, OfflineBanner } from './components/States'
import { SignIn } from './pages/SignIn'
import { Onboarding } from './pages/Onboarding'
import { Profile } from './pages/Profile'
import { Discover } from './pages/Discover'
import { GroupPage } from './pages/GroupPage'
import { CreateGroup } from './pages/CreateGroup'
import { EditGroup } from './pages/EditGroup'
import { NewSession } from './pages/NewSession'
import { MyGroups } from './pages/MyGroups'
import { SessionPage } from './pages/SessionPage'
import { t } from './i18n/es'

// Screens with the bottom tab bar. Keying the outlet by path re-runs the
// fade-in, which gives the cross-fade between tabs.
function TabsLayout() {
  const { pathname } = useLocation()
  return (
    <>
      <div key={pathname} className="fade-in">
        <Outlet />
      </div>
      <TabBar />
    </>
  )
}

// Decides what a person sees: sign-in, onboarding, or the app.
function Gate() {
  const { loading, session, profile } = useAuth()
  if (loading) return <div className="center muted">{t.app.loading}</div>
  if (!session) return <SignIn />
  if (!isOnboarded(profile)) return <Onboarding />
  return (
    <Routes>
      <Route element={<TabsLayout />}>
        <Route index element={<Discover />} />
        <Route path="mis-grupos" element={<MyGroups />} />
        <Route path="crear" element={<CreateGroup />} />
        <Route path="perfil" element={<Profile />} />
      </Route>
      {/* Screens behind the tabs: no tab bar, a back button instead. */}
      <Route path="grupo/:id" element={<GroupPage />} />
      <Route path="grupo/:id/editar" element={<EditGroup />} />
      <Route path="grupo/:id/nueva-sesion" element={<NewSession />} />
      <Route path="sesion/:id" element={<SessionPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <OfflineBanner />
          <Gate />
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  )
}
