import { lazy, Suspense, useEffect, useState } from 'react'
import { Route, Routes, Navigate, useParams, Outlet } from 'react-router-dom'
import Navbar from './components/Navbar'
import ErrorBoundary from './components/ErrorBoundary'
import { CurrencyProvider } from './context/CurrencyContext'
import { I18nProvider, useI18n, Language, LANGUAGES } from './context/I18nContext'
import { recordSiteVisit, logClientError } from './lib/analytics'
import { importWithRetry, lazyWithRetry } from './lib/lazyRetry'

const AnalyticsDeferred = lazy(() => {
  return new Promise<{ default: React.ComponentType }>((resolve) => {
    const isLocal =
      typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')

    if (isLocal) {
      resolve({ default: () => null })
      return
    }

    const load = () =>
      import('@vercel/analytics/react')
        .then((m) => ({ default: m.Analytics }))
        .catch(() => ({ default: () => null }))
    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      ;(window as any).requestIdleCallback(() => resolve(load()))
    } else {
      setTimeout(() => resolve(load()), 2000)
    }
  })
})

import Home from './pages/Home'
const TripDetailPage = lazyWithRetry(() => import('./pages/TripDetailPage'))
const TripStatus = lazyWithRetry(() => import('./pages/TripStatus'))
const Dashboard = lazyWithRetry(() => import('./pages/driver/Dashboard'))
const TouristAuth = lazyWithRetry(() => import('./pages/auth/TouristAuth'))
const UserDashboard = lazyWithRetry(() => import('./pages/UserDashboard'))
const BookingPage = lazyWithRetry(() => import('./pages/BookingPage'))
const PrivacyPage = lazyWithRetry(() => import('./pages/PrivacyPage'))
const TermsPage = lazyWithRetry(() => import('./pages/TermsPage'))

// Language Route Wrapper: Validates :lang param, syncs with I18nContext without forcing persistent storage
function LanguageRouteWrapper() {
  const { lang: paramLang } = useParams<{ lang: string }>()
  const { lang, setLang } = useI18n()
  const validCodes = LANGUAGES.map((l) => l.code)
  const cleanLang = paramLang ? paramLang.replace(/[\])}\s]+$/, '') : ''

  useEffect(() => {
    if (cleanLang && validCodes.includes(cleanLang as Language) && cleanLang !== lang) {
      setLang(cleanLang as Language, false)
    }
  }, [cleanLang, lang, setLang, validCodes])

  if (paramLang && paramLang !== cleanLang && validCodes.includes(cleanLang as Language)) {
    return <Navigate to={`/${cleanLang}`} replace />
  }

  if (!cleanLang || !validCodes.includes(cleanLang as Language)) {
    return <Navigate to={`/${lang}`} replace />
  }

  return <Outlet />
}

// Root redirect component: Geo-routes first-time visitors by country / IP, or respects saved manual language
function RootRedirect() {
  const [targetLang, setTargetLang] = useState<Language | null>(() => {
    try {
      const saved = localStorage.getItem('submarina_lang') as Language
      if (saved && LANGUAGES.some((l) => l.code === saved)) {
        return saved
      }
    } catch {}
    return null
  })

  useEffect(() => {
    if (targetLang) return

    let isMounted = true
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 2500)

    importWithRetry(() => import('./lib/geo'))
      .then(({ detectGeoLanguage, getBrowserLanguage }) => {
        return detectGeoLanguage(controller.signal)
          .then((detected) => {
            if (isMounted) setTargetLang(detected)
          })
          .catch(() => {
            if (isMounted) setTargetLang(getBrowserLanguage())
          })
      })
      .catch(() => {
        if (!isMounted) return
        const nav = (typeof navigator !== 'undefined' ? navigator.language : 'en').toLowerCase()
        const match = (['fr', 'de', 'it', 'es', 'zh', 'ar'] as const).find((c) => nav.startsWith(c))
        setTargetLang(match || 'en')
      })
      .finally(() => {
        clearTimeout(timer)
      })

    return () => {
      isMounted = false
      controller.abort()
      clearTimeout(timer)
    }
  }, [targetLang])

  if (!targetLang) {
    return <main className="min-h-screen bg-paper" aria-busy="true" />
  }

  return <Navigate to={`/${targetLang}`} replace />
}

// Trip redirect component: handles unlocalized /trips/:slug -> /:lang/trips/:slug
function TripRedirect() {
  const { slug } = useParams<{ slug: string }>()
  const { lang } = useI18n()
  const cleanSlug = slug ? slug.replace(/[\])}\s]+$/, '') : ''
  return <Navigate to={`/${lang}/trips/${cleanSlug}`} replace />
}

export default function App() {
  useEffect(() => {
    // Record visitor session on public pages
    recordSiteVisit()

    // Global client error logging for unhandled promise rejections and runtime errors
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      logClientError(event.reason, 'unhandledrejection')
    }

    const handleError = (event: ErrorEvent) => {
      logClientError(event.error || event.message, 'window.error')
    }

    window.addEventListener('unhandledrejection', handleUnhandledRejection)
    window.addEventListener('error', handleError)

    return () => {
      window.removeEventListener('unhandledrejection', handleUnhandledRejection)
      window.removeEventListener('error', handleError)
    }
  }, [])

  return (
    <ErrorBoundary>
      <I18nProvider>
        <CurrencyProvider>
          <Navbar />
          <Suspense fallback={<main className="min-h-screen bg-paper" aria-busy="true" />}>
            <Routes>
              {/* Root redirect to preferred or detected language */}
              <Route path="/" element={<RootRedirect />} />

              {/* Localized routes with :lang prefix: /en, /de, /fr, /zh, /ar, /it, /es */}
              <Route path="/:lang" element={<LanguageRouteWrapper />}>
                <Route index element={<Home />} />
                <Route path="trips/:slug" element={<TripDetailPage />} />
                <Route path="book" element={<BookingPage />} />
                <Route path="my-trips" element={<UserDashboard />} />
                <Route path="privacy" element={<PrivacyPage />} />
                <Route path="terms" element={<TermsPage />} />
              </Route>

              {/* Direct unlocalized routes with auto-redirects or auth */}
              <Route path="/trips/:slug" element={<TripRedirect />} />
              <Route path="/trip/:token" element={<TripStatus />} />
              <Route path="/book" element={<Navigate to="/en/book" replace />} />
              <Route path="/privacy" element={<Navigate to="/en/privacy" replace />} />
              <Route path="/terms" element={<Navigate to="/en/terms" replace />} />
              <Route path="/auth" element={<TouristAuth />} />
              <Route path="/login" element={<TouristAuth />} />
              <Route path="/my-trips" element={<UserDashboard />} />

              {/* Protected Admin Console */}
              <Route path="/admin" element={<Dashboard />} />
              <Route path="/admin/login" element={<Navigate to="/login" replace />} />

              {/* Aliases */}
              <Route path="/driver" element={<Navigate to="/admin" replace />} />
              <Route path="/driver/login" element={<Navigate to="/login" replace />} />
              <Route path="*" element={<Navigate to="/en" replace />} />
            </Routes>
          </Suspense>
          <Suspense fallback={null}>
            <AnalyticsDeferred />
          </Suspense>
        </CurrencyProvider>
      </I18nProvider>
    </ErrorBoundary>
  )
}
