import { lazy, Suspense } from 'react'
import { Route, Routes, Navigate } from 'react-router-dom'
import Navbar from './components/Navbar'
import { CurrencyProvider } from './context/CurrencyContext'
import { I18nProvider } from './context/I18nContext'

const Home = lazy(() => import('./pages/Home'))
const TripStatus = lazy(() => import('./pages/TripStatus'))
const Dashboard = lazy(() => import('./pages/driver/Dashboard'))
const TouristAuth = lazy(() => import('./pages/auth/TouristAuth'))
const UserDashboard = lazy(() => import('./pages/UserDashboard'))

export default function App() {
  return (
    <I18nProvider>
      <CurrencyProvider>
        <Navbar />
        <Suspense fallback={<main className="min-h-screen bg-paper" aria-busy="true" />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/trip/:token" element={<TripStatus />} />
            <Route path="/auth" element={<TouristAuth />} />
            <Route path="/login" element={<TouristAuth />} />
            <Route path="/my-trips" element={<UserDashboard />} />

            {/* Protected Admin Console */}
            <Route path="/admin" element={<Dashboard />} />
            <Route path="/admin/login" element={<Navigate to="/login" replace />} />

            {/* Aliases */}
            <Route path="/driver" element={<Navigate to="/admin" replace />} />
            <Route path="/driver/login" element={<Navigate to="/login" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </CurrencyProvider>
    </I18nProvider>
  )
}
