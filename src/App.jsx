import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './lib/auth'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Patients from './pages/Patients'
import PatientProfile from './pages/PatientProfile'
import ScheduleSession from './pages/ScheduleSession'
import StartSession from './pages/StartSession'
import SessionDetail from './pages/SessionDetail'
import Machines from './pages/Machines'
import Staff from './pages/Staff'

function ProtectedRoute({ children, roles }) {
  const { isAuthenticated, hasRole } = useAuth()
  if (!isAuthenticated) return <Navigate to="/login" replace />
  if (roles && !hasRole(...roles)) return <Navigate to="/dashboard" replace />
  return children
}

function AppRoutes() {
  const { isAuthenticated } = useAuth()

  return (
    <Routes>
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <Login />}
      />
      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/patients" element={<Patients />} />
        <Route path="/patients/:id" element={<PatientProfile />} />
        <Route
          path="/sessions/schedule"
          element={
            <ProtectedRoute roles={['NURSE', 'NEPHROLOGIST']}>
              <ScheduleSession />
            </ProtectedRoute>
          }
        />
        <Route
          path="/sessions/:id/start"
          element={
            <ProtectedRoute roles={['NURSE', 'NEPHROLOGIST']}>
              <StartSession />
            </ProtectedRoute>
          }
        />
        <Route path="/sessions/:id" element={<SessionDetail />} />
        <Route path="/machines" element={<Machines />} />
        <Route
          path="/staff"
          element={
            <ProtectedRoute roles={['ADMIN']}>
              <Staff />
            </ProtectedRoute>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to={isAuthenticated ? '/dashboard' : '/login'} replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  )
}
