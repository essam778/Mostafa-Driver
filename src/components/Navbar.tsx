import { useState, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Menu, X, Car, UserCheck, User, ArrowRight, ShieldCheck, LogOut, Globe } from 'lucide-react'
import LanguageSwitcher from './LanguageSwitcher'
import { useI18n, LANGUAGES, Language, getLocalizedPath } from '../context/I18nContext'
import { FlagIcon } from './FlagIcon'
import InstallPwaButton from './InstallPwaButton'

export default function Navbar() {
  const { t, lang, setLang } = useI18n()
  const location = useLocation()
  const navigate = useNavigate()
  const onHome = location.pathname === '/' || /^\/(en|fr|de|it|es|zh|ar)\/?$/.test(location.pathname)
  const [scrolled, setScrolled] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [user, setUser] = useState<any>(null)
  const [isAdmin, setIsAdmin] = useState(false)

  useEffect(() => {
    let hasToken = false
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i)
        if (key && key.startsWith('sb-') && key.endsWith('-auth-token')) {
          hasToken = true
          break
        }
      }
    } catch {}

    if (!hasToken) {
      return
    }

    let lastUserId: string | null | undefined = undefined
    let isMounted = true
    let unsub: (() => void) | undefined

    const initAuth = async () => {
      try {
        const { supabase } = await import('../lib/supabase')
        if (!isMounted) return

        const {
          data: { subscription },
        } = supabase.auth.onAuthStateChange(async (_event, session) => {
          const u = session?.user ?? null
          const currentId = u?.id ?? null

          if (lastUserId === currentId) return
          lastUserId = currentId

          setUser(u)
          if (u) {
            const { data: isDrv } = await supabase.rpc('is_driver')
            if (isMounted) setIsAdmin(Boolean(isDrv))
          } else {
            if (isMounted) setIsAdmin(false)
          }
        })

        unsub = () => subscription.unsubscribe()
      } catch (err) {
        console.warn('[Navbar] Auth check notice:', err)
      }
    }

    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      const id = (window as any).requestIdleCallback(initAuth)
      return () => {
        isMounted = false
        ;(window as any).cancelIdleCallback(id)
        unsub?.()
      }
    } else {
      const timer = setTimeout(initAuth, 1200)
      return () => {
        isMounted = false
        clearTimeout(timer)
        unsub?.()
      }
    }
  }, [])

  const handleSignOut = async () => {
    const { supabase } = await import('../lib/supabase')
    await supabase.auth.signOut()
    setUser(null)
    setIsAdmin(false)
    window.location.href = '/'
  }

  useEffect(() => {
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

  const handleSelectMobileLang = (newCode: Language) => {
    setLang(newCode, true)
    closeMenu()
    const targetUrl = getLocalizedPath(location.pathname, newCode, location.search, location.hash)
    navigate(targetUrl, { replace: true })
  }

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
        className={`fixed inset-x-0 top-0 z-30 transition-all duration-300 ease-out ${
          scrolled
            ? 'bg-paper/95 backdrop-blur-md shadow-md py-3 text-ink border-b border-ink/10'
            : isLight
            ? 'bg-gradient-to-b from-black/80 via-black/40 to-transparent py-4 text-white'
            : 'bg-paper py-4 text-ink border-b border-ink/10'
        }`}
      >
        <div className="mx-auto flex max-w-[1280px] items-center justify-between px-4 sm:px-6">
          {/* Brand Logo & Name: Submarina Trips */}
          <Link
            to={`/${lang}`}
            onClick={handleBrandClick}
            className="flex shrink-0 items-center gap-2.5 group cursor-pointer"
            title="Submarina Trips - Home"
          >
            <img
              src="/logo.webp"
              alt=""
              aria-hidden="true"
              width="36"
              height="36"
              className="h-8 sm:h-9 w-auto max-w-[140px] sm:max-w-[160px] object-contain transition-transform duration-300 group-hover:scale-105"
            />
            <span className="whitespace-nowrap text-base sm:text-lg font-black tracking-tight leading-none block">
              Submarina Trips
            </span>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-7 text-xs sm:text-sm font-semibold">
            <a href={`/${lang}#trips`} className="hover:text-nile hover:opacity-100 transition-colors">
              {t('nav.trips')}
            </a>
            <a href={`/${lang}#fleet`} className="hover:text-nile hover:opacity-100 transition-colors">
              {t('nav.fleet')}
            </a>
            <a href={`/${lang}#reviews`} className="hover:text-nile hover:opacity-100 transition-colors">
              {t('nav.reviews')}
            </a>
          </nav>

          {/* Language Switcher & User Account (No currency coins per requirement!) */}
          <div className="hidden md:flex items-center gap-3">
            {/* Language Switcher with country flags */}
            <LanguageSwitcher />

            {/* Account status: Admin vs Tourist vs Guest (Normal login for all) */}
            {isAdmin ? (
              <div className="flex items-center gap-1.5">
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 text-amber-900 border border-amber-500/30 px-3 py-1.5 text-xs font-black hover:bg-amber-500 hover:text-white transition-all shadow-sm"
                  title="Admin Dispatch Console"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-amber-600" />
                  <span>{t('nav.admin')}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="rounded-full p-1.5 text-muted hover:text-ink hover:bg-sand transition-colors"
                  title={t('nav.logout')}
                  aria-label={t('nav.logout')}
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
                  aria-label={t('nav.logout')}
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold hover:opacity-80 transition-all border border-current/25"
              >
                <User className="h-3.5 w-3.5" />
                <span>{t('nav.signin')}</span>
              </Link>
            )}

            {/* Book Trip CTA */}
            <Link
              to={`/${lang}/book`}
              className="rounded-full bg-nile px-4 py-2 text-xs font-bold text-white shadow-md hover:bg-ink transition-all duration-200"
            >
              {t('nav.bookNow')}
            </Link>
          </div>

          {/* Mobile menu trigger */}
          <div className="flex md:hidden items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-current hover:bg-black/10 transition-colors"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </header>

      {/* Full-screen Mobile Menu */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-paper text-ink md:hidden animate-in fade-in duration-200">
          <div className="flex min-h-full flex-col">
            {/* Top bar */}
            <div className="flex items-center justify-between border-b border-ink/10 px-5 py-4">
              <Link to={`/${lang}`} onClick={closeMenu} className="flex min-h-[44px] items-center gap-2.5">
                <img
                  src="/logo.webp"
                  alt=""
                  aria-hidden="true"
                  width="32"
                  height="32"
                  className="h-8 w-auto max-w-[120px] object-contain"
                />
                <span className="whitespace-nowrap text-base font-black tracking-tight">
                  Submarina Trips
                </span>
              </Link>
              <button
                type="button"
                onClick={closeMenu}
                className="rounded-xl p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center text-ink transition-colors hover:bg-sand"
                aria-label="Close menu"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            {/* Links & In-Menu Language Selection */}
            <nav className="flex flex-1 flex-col px-5 py-5 space-y-4">
              <div className="space-y-1">
                <a
                  href={`/${lang}#trips`}
                  onClick={closeMenu}
                  className="flex items-center justify-between rounded-2xl bg-sand/40 p-3.5 text-base font-bold text-ink hover:bg-sand transition-colors"
                >
                  <span>{t('nav.trips')}</span>
                  <ArrowRight className="h-4 w-4 text-nile rtl:rotate-180" />
                </a>
                <a
                  href={`/${lang}#fleet`}
                  onClick={closeMenu}
                  className="flex items-center justify-between rounded-2xl bg-sand/40 p-3.5 text-base font-bold text-ink hover:bg-sand transition-colors"
                >
                  <span>{t('nav.fleet')}</span>
                  <ArrowRight className="h-4 w-4 text-nile rtl:rotate-180" />
                </a>
                <a
                  href={`/${lang}#reviews`}
                  onClick={closeMenu}
                  className="flex items-center justify-between rounded-2xl bg-sand/40 p-3.5 text-base font-bold text-ink hover:bg-sand transition-colors"
                >
                  <span>{t('nav.reviews')}</span>
                  <ArrowRight className="h-4 w-4 text-nile rtl:rotate-180" />
                </a>

                {/* Primary Book Now Action on Mobile */}
                <Link
                  to={`/${lang}/book`}
                  onClick={closeMenu}
                  className="flex items-center justify-center gap-2 rounded-2xl bg-nile p-4 text-base font-black text-white shadow-lg hover:bg-ink transition-colors mt-2"
                >
                  <Car className="h-5 w-5" />
                  <span>{t('nav.bookNow')}</span>
                </Link>
              </div>

              {/* Language Selector Inside Mobile Menu */}
              <div className="rounded-2xl bg-sand/60 p-4 border border-ink/10">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted mb-3">
                  <Globe className="h-3.5 w-3.5 text-nile" />
                  <span>{t('nav.chooseLanguage')}</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {LANGUAGES.map((item) => {
                    const active = item.code === lang
                    return (
                      <button
                        key={item.code}
                        type="button"
                        onClick={() => handleSelectMobileLang(item.code)}
                        className={`flex min-h-[44px] items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold transition-all ${
                          active
                            ? 'bg-nile text-white shadow-sm ring-2 ring-nile/20'
                            : 'bg-white text-ink border border-ink/10 hover:bg-sand/60'
                        }`}
                      >
                        <FlagIcon code={item.code} className="w-4 h-3 rounded-[2px] shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Install PWA App Button */}
              <div className="pt-1">
                <InstallPwaButton className="w-full justify-center py-3 text-xs" />
              </div>

              {/* Account Section */}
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
                      className="flex w-full min-w-0 items-center justify-center gap-2 rounded-xl bg-sand p-2.5 text-xs font-bold text-muted hover:text-ink transition-colors"
                    >
                      <LogOut className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{t('nav.logout')} ({user.email})</span>
                    </button>
                  </div>
                ) : (
                  <Link
                    to="/login"
                    onClick={closeMenu}
                    className="flex items-center justify-center gap-2 rounded-xl bg-sand p-3 text-sm font-bold text-ink"
                  >
                    <User className="h-4 w-4" />
                    <span>{t('nav.signin')}</span>
                  </Link>
                )}

                <a
                  href={`/${lang}#book`}
                  onClick={closeMenu}
                  className="block w-full rounded-full bg-nile px-4 py-3 text-center text-sm font-bold text-white shadow-md hover:bg-ink transition-colors"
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
