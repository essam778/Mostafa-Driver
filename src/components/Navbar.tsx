import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Menu, X, Car, UserCheck, User, ArrowRight, ShieldCheck, LogOut } from 'lucide-react'
import CurrencySwitcher from './CurrencySwitcher'
import LanguageSwitcher from './LanguageSwitcher'
import { useI18n } from '../context/I18nContext'
import { supabase } from '../lib/supabase'

import InstallPwaButton from './InstallPwaButton'

export default function Navbar() {
  const { t } = useI18n()
  const location = useLocation()
  const onHome = location.pathname === '/'
  const [scrolled, setScrolled] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [user, setUser] = useState<any>(null)
  const [isAdmin, setIsAdmin] = useState(false)

  useEffect(() => {
    let lastUserId: string | null | undefined = undefined

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      const u = session?.user ?? null
      const currentId = u?.id ?? null

      // Prevent redundant network roundtrips if user state didn't change
      if (lastUserId === currentId) return
      lastUserId = currentId

      setUser(u)
      if (u) {
        const { data: isDrv } = await supabase.rpc('is_driver')
        setIsAdmin(Boolean(isDrv))
      } else {
        setIsAdmin(false)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    setUser(null)
    setIsAdmin(false)
    window.location.href = '/'
  }

  useEffect(() => {
    // Throttle the scroll listener so it fires at most once per animation frame
    let ticking = false
    const handleScroll = () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          setScrolled(window.scrollY > 30)
          ticking = false
        })
        ticking = true
      }
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // Lock body scroll while the full-screen menu is open, and auto-close on desktop
  useEffect(() => {
    if (!mobileMenuOpen) return
    const original = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const mq = window.matchMedia('(min-width: 768px)')
    const handleResize = () => {
      if (mq.matches) setMobileMenuOpen(false)
    }
    handleResize()
    mq.addEventListener('change', handleResize)

    return () => {
      document.body.style.overflow = original
      mq.removeEventListener('change', handleResize)
    }
  }, [mobileMenuOpen])

  const closeMenu = () => setMobileMenuOpen(false)

  const handleBrandClick = (e: React.MouseEvent) => {
    if (onHome) {
      e.preventDefault()
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const isLight = onHome && !scrolled

  return (
    <>
    <header
      className={`fixed inset-x-0 top-0 z-30 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        scrolled
          ? 'bg-paper/95 backdrop-blur-md shadow-md py-3 text-ink border-b border-ink/10'
          : isLight
          ? 'bg-gradient-to-b from-ink/80 via-ink/40 to-transparent py-4 text-white'
          : 'bg-paper py-4 text-ink border-b border-ink/10'
      }`}
    >
      <div className="mx-auto flex max-w-[1280px] items-center justify-between px-6">
        {/* Brand: "Ride Luxor" (clicking scrolls to top / refreshes) */}
        <Link
          to="/"
          onClick={handleBrandClick}
          className="flex shrink-0 items-center gap-1.5 sm:gap-2.5 group cursor-pointer"
          title="Ride Luxor - Home"
        >
          <div className="flex h-7 w-7 sm:h-9 sm:w-9 lg:h-8 lg:w-8 items-center justify-center rounded-lg sm:rounded-2xl overflow-hidden shadow-md transition-transform duration-300 group-hover:scale-105">
            <img src="/favicon.svg" alt="Ride Luxor Logo" className="h-full w-full object-cover" />
          </div>
          <div>
            <span className="whitespace-nowrap text-sm sm:text-lg lg:text-lg font-black tracking-tight leading-none block">
              Ride Luxor
            </span>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="hidden lg:flex items-center gap-7 text-sm font-semibold">
          <a href="/#trips" className="hover:opacity-75 transition-opacity">
            {t('nav.trips')}
          </a>
          <a href="/#about" className="hover:opacity-75 transition-opacity">
            {t('nav.about')}
          </a>
          <a href="/#reviews" className="hover:opacity-75 transition-opacity">
            {t('nav.reviews')}
          </a>
        </nav>

        {/* Currency Switcher, Language & User Account */}
        <div className="hidden md:flex items-center gap-3">
          <LanguageSwitcher />
          <CurrencySwitcher compact />

          {/* Account status: Admin vs Tourist vs Guest */}
          {isAdmin ? (
            <div className="flex items-center gap-1.5">
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 text-amber-900 border border-amber-500/30 px-3 py-1.5 text-xs font-black hover:bg-amber-500 hover:text-white transition-all shadow-sm"
                title="Captain Admin Console"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-amber-600" />
                <span>{t('nav.admin')}</span>
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                className="rounded-full p-1.5 text-muted hover:text-ink hover:bg-sand transition-colors"
                title={t('nav.logout')}
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : user ? (
            <div className="flex items-center gap-1.5">
              <Link
                to="/my-trips"
                className="inline-flex items-center gap-1.5 rounded-full bg-nile/10 text-nile px-3.5 py-1.5 text-xs font-bold hover:bg-nile hover:text-white transition-all shadow-sm"
                title="Traveler Dashboard"
              >
                <UserCheck className="h-3.5 w-3.5" />
                <span>{t('nav.dashboard')}</span>
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                className="rounded-full p-1.5 text-muted hover:text-ink hover:bg-sand transition-colors"
                title={t('nav.logout')}
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <Link
              to="/auth"
              className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold hover:opacity-80 transition-all border border-current/25"
            >
              <User className="h-3.5 w-3.5" />
              <span>{t('nav.signin')}</span>
            </Link>
          )}

          {/* Book Trip CTA */}
          <a
            href="/#book"
            className={`rounded-full px-4 py-2 text-xs font-bold transition-all duration-300 shadow hover:shadow-lg ${
              isLight
                ? 'bg-blue-600 text-white hover:bg-blue-700'
                : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            {t('nav.bookNow')}
          </a>
        </div>

        {/* Mobile menu trigger */}
        <div className="flex md:hidden items-center gap-2">
          <LanguageSwitcher />

          {isAdmin ? (
            <Link
              to="/admin"
              className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 text-amber-900 border border-amber-500/40 px-2 py-0.5 text-[10px] font-black"
              title="Admin Console"
            >
              <ShieldCheck className="h-3 w-3 text-amber-700" />
              <span>Admin</span>
            </Link>
          ) : user ? (
            <Link
              to="/my-trips"
              className="inline-flex items-center gap-1 rounded-full bg-nile/15 text-nile px-2 py-0.5 text-[10px] font-bold"
              title="Dashboard"
            >
              <UserCheck className="h-3 w-3" />
              <span>Dashboard</span>
            </Link>
          ) : null}

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-1.5 rounded-xl hover:bg-black/10 transition-colors"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>
    </header>

      {/* Full-screen Mobile Menu */}
      {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-paper text-ink md:hidden">
            <div className="flex min-h-full flex-col">
              {/* Top bar */}
              <div className="flex items-center justify-between border-b border-ink/10 px-6 py-4">
                <Link to="/" onClick={closeMenu} className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl overflow-hidden shadow-md">
                    <img src="/favicon.svg" alt="Ride Luxor Logo" className="h-full w-full object-cover" />
                  </div>
                  <span className="whitespace-nowrap text-base font-black tracking-tight">
                    Ride Luxor
                  </span>
                </Link>
                <div className="flex items-center gap-2">
                  <InstallPwaButton />
                  <button
                    type="button"
                    onClick={closeMenu}
                    className="rounded-xl p-2 text-ink transition-colors hover:bg-sand"
                    aria-label="Close menu"
                  >
                    <X className="h-6 w-6" />
                  </button>
                </div>
              </div>

              {/* Links */}
              <nav className="flex flex-1 flex-col px-6 py-6">
                <a
                  href="/#trips"
                  onClick={closeMenu}
                  className="flex items-center justify-between border-b border-ink/10 py-4 text-xl font-bold"
                >
                  <span>{t('nav.trips')}</span>
                  <ArrowRight className="h-5 w-5 text-nile rtl:rotate-180" />
                </a>
                <a
                  href="/#about"
                  onClick={closeMenu}
                  className="flex items-center justify-between border-b border-ink/10 py-4 text-xl font-bold"
                >
                  <span>{t('nav.about')}</span>
                  <ArrowRight className="h-5 w-5 text-nile rtl:rotate-180" />
                </a>
                <a
                  href="/#reviews"
                  onClick={closeMenu}
                  className="flex items-center justify-between border-b border-ink/10 py-4 text-xl font-bold"
                >
                  <span>{t('nav.reviews')}</span>
                  <ArrowRight className="h-5 w-5 text-nile rtl:rotate-180" />
                </a>

                <div className="mt-6 flex items-center justify-between rounded-2xl bg-sand/60 p-3 border border-ink/10">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted">
                    Language / اللغة
                  </span>
                  <LanguageSwitcher />
                </div>

                <div className="mt-4">
                  <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-muted">
                    Currency
                  </span>
                  <CurrencySwitcher />
                </div>

                <div className="mt-6 space-y-2.5">
                  {isAdmin ? (
                    <div className="space-y-2">
                      <Link
                        to="/admin"
                        onClick={closeMenu}
                        className="flex items-center justify-center gap-2 rounded-xl bg-amber-500/15 border border-amber-500/30 p-3 text-sm font-black text-amber-900 shadow-sm"
                      >
                        <ShieldCheck className="h-4 w-4 text-amber-600" />
                        <span>{t('nav.admin')}</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          closeMenu()
                          handleSignOut()
                        }}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-sand p-2.5 text-xs font-bold text-muted hover:text-ink transition-colors"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>{t('nav.logout')}</span>
                      </button>
                    </div>
                  ) : user ? (
                    <div className="space-y-2">
                      <Link
                        to="/my-trips"
                        onClick={closeMenu}
                        className="flex items-center justify-center gap-2 rounded-xl bg-nile/10 p-3 text-sm font-bold text-nile shadow-sm"
                      >
                        <UserCheck className="h-4 w-4" />
                        <span>{t('nav.dashboard')}</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          closeMenu()
                          handleSignOut()
                        }}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-sand p-2.5 text-xs font-bold text-muted hover:text-ink transition-colors"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>{t('nav.logout')} ({user.email})</span>
                      </button>
                    </div>
                  ) : (
                    <Link
                      to="/auth"
                      onClick={closeMenu}
                      className="flex items-center justify-center gap-2 rounded-xl bg-sand p-3 text-sm font-bold text-ink"
                    >
                      <User className="h-4 w-4" />
                      <span>{t('nav.signin')}</span>
                    </Link>
                  )}

                  <a
                    href="/#book"
                    onClick={closeMenu}
                    className="block w-full rounded-full bg-blue-600 px-4 py-3 text-center text-sm font-bold text-white shadow-md transition-colors hover:bg-blue-700"
                  >
                    {t('nav.bookPrivate')}
                  </a>
                </div>
              </nav>
            </div>
          </div>
      )}
    </>
  )
}
