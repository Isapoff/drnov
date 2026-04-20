import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuth, AuthProvider } from './context/AuthContext'
import AppLayout from './components/layout/AppLayout'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import PatientsPage from './pages/PatientsPage'
import PatientDetailPage from './pages/PatientDetailPage'
import BookingPage from './pages/BookingPage'
import { SchedulePage, BranchesPage, DoctorsPage } from './pages/SchedulePage'
import { DocDashboardPage, DocSchedulePage, DocPatientsPage } from './pages/DocCabinetPages'

function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth()
  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', color: 'var(--tx3)' }}><div className="spinner" /></div>
  if (!user) return <Navigate to="/login" replace />
  if (role && user.role !== role) return <Navigate to={user.role === 'doctor' ? '/doctor/dashboard' : '/dashboard'} replace />
  return children
}

function AppRoutes() {
  const { user, loading } = useAuth()
  if (loading) return null

  return (
    <Routes>
      <Route path="/login" element={!user ? <LoginPage /> : <Navigate to={user.role === 'doctor' ? '/doctor/dashboard' : '/dashboard'} replace />} />

      {/* Admin routes */}
      <Route path="/dashboard" element={<ProtectedRoute role="admin"><AppLayout><DashboardPage /></AppLayout></ProtectedRoute>} />
      <Route path="/patients" element={<ProtectedRoute role="admin"><AppLayout><PatientsPage /></AppLayout></ProtectedRoute>} />
      <Route path="/patients/:id" element={<ProtectedRoute><AppLayout><PatientDetailPage /></AppLayout></ProtectedRoute>} />
      <Route path="/booking" element={<ProtectedRoute role="admin"><AppLayout><BookingPage /></AppLayout></ProtectedRoute>} />
      <Route path="/schedule" element={<ProtectedRoute role="admin"><AppLayout><SchedulePage /></AppLayout></ProtectedRoute>} />
      <Route path="/branches" element={<ProtectedRoute role="admin"><AppLayout><BranchesPage /></AppLayout></ProtectedRoute>} />
      <Route path="/doctors" element={<ProtectedRoute role="admin"><AppLayout><DoctorsPage /></AppLayout></ProtectedRoute>} />

      {/* Doctor routes */}
      <Route path="/doctor/dashboard" element={<ProtectedRoute role="doctor"><AppLayout><DocDashboardPage /></AppLayout></ProtectedRoute>} />
      <Route path="/doctor/schedule"  element={<ProtectedRoute role="doctor"><AppLayout><DocSchedulePage /></AppLayout></ProtectedRoute>} />
      <Route path="/doctor/patients"  element={<ProtectedRoute role="doctor"><AppLayout><DocPatientsPage /></AppLayout></ProtectedRoute>} />

      {/* Fallback */}
      <Route path="*" element={<Navigate to={user ? (user.role === 'doctor' ? '/doctor/dashboard' : '/dashboard') : '/login'} replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  )
}
