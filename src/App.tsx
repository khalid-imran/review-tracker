import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './features/auth/AuthProvider'
import LoginPage from './features/auth/LoginPage'
import Layout from './components/Layout'
import RatePage from './features/ratings/RatePage'
import EmployeesPage from './features/employees/EmployeesPage'

// Lazy-loaded so chart.js stays out of the main bundle
const ReportPage = lazy(() => import('./features/reports/ReportPage'))

function Protected() {
  const { session, loading } = useAuth()
  if (loading) return <div className="page-loading fullscreen">Loading…</div>
  if (!session) return <Navigate to="/login" replace />
  return (
    <Layout>
      <Outlet />
    </Layout>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<Protected />}>
            <Route path="/" element={<RatePage />} />
            <Route path="/employees" element={<EmployeesPage />} />
            <Route
              path="/report"
              element={
                <Suspense fallback={<div className="page-loading">Loading report…</div>}>
                  <ReportPage />
                </Suspense>
              }
            />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
