import { FormEvent, useState } from 'react'
import { useNavigate, Link, useSearchParams } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useI18n } from '../../context/I18nContext'
import { Car, Mail, Lock, User, ArrowLeft, ShieldCheck, Check } from 'lucide-react'

function getSafeRedirect(target: string | null): string {
  if (!target) return '/my-trips'
  // Disallow external or protocol-relative redirects (e.g. //evil.com or /\evil.com)
  if (target.startsWith('/') && !target.startsWith('//') && !target.startsWith('/\\')) {
    return target
  }
  return '/my-trips'
}

export default function TouristAuth() {
  const { t } = useI18n()
  const nav = useNavigate()
  const [searchParams] = useSearchParams()
  const redirectTarget = searchParams.get('redirect')
  const initialMode = searchParams.get('mode') === 'signup' ? 'signup' : 'login'

  const [mode, setMode] = useState<'login' | 'signup'>(initialMode)
  const [err, setErr] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setErr('')
    setMsg('')
    setBusy(true)

    const f = new FormData(e.currentTarget)
    const email = String(f.get('email')).trim()
    const password = String(f.get('password'))

    if (mode === 'signup') {
      const name = String(f.get('name') || '').trim()
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: name,
          },
        },
      })
      setBusy(false)
      if (error) {
        setErr(error.message)
      } else if (data.session) {
        nav(getSafeRedirect(redirectTarget))
      } else {
        setMsg(t('auth.accountCreated'))
        setMode('login')
      }
    } else {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })
      if (error) {
        setBusy(false)
        setErr(error.message)
        return
      }

      // Check if this account has driver/admin permissions
      const { data: isDrv } = await supabase.rpc('is_driver')
      setBusy(false)

      if (isDrv) {
        nav('/admin')
      } else {
        nav(getSafeRedirect(redirectTarget))
      }
    }
  }

  return (
    <main className="min-h-screen bg-sand/30 flex items-center justify-center px-6 py-28 overflow-x-hidden">
      <div className="w-full max-w-md">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-muted hover:text-ink mb-6 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{t('auth.backHome')}</span>
        </Link>

        <div className="overflow-hidden rounded-3xl bg-white p-8 sm:p-10 shadow-2xl border border-ink/10">
          {/* Header */}
          <div className="flex items-center gap-3 mb-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-nile text-white shadow-md">
              <Car className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-ink">{t('auth.portalHeading')}</h1>
              <p className="text-xs text-muted">{t('auth.portalSub')}</p>
            </div>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="flex rounded-2xl bg-sand/60 p-1 mb-6 border border-ink/10">
            <button
              type="button"
              onClick={() => {
                setMode('login')
                setErr('')
              }}
              className={`flex-1 rounded-xl py-2 text-xs font-bold transition-all ${
                mode === 'login'
                  ? 'bg-white text-ink shadow-sm'
                  : 'text-muted hover:text-ink'
              }`}
            >
              {t('auth.signInTab')}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup')
                setErr('')
              }}
              className={`flex-1 rounded-xl py-2 text-xs font-bold transition-all ${
                mode === 'signup'
                  ? 'bg-white text-ink shadow-sm'
                  : 'text-muted hover:text-ink'
              }`}
            >
              {t('auth.createAccountTab')}
            </button>
          </div>

          {/* Alerts */}
          {err && (
            <div className="mb-4 rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-900 border border-red-200">
              {err}
            </div>
          )}
          {msg && (
            <div className="mb-4 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-900 border border-emerald-200">
              {msg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1.5">
                  {t('auth.fullName')}
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-3.5 h-4 w-4 text-muted rtl:left-auto rtl:right-3.5" />
                  <input
                    type="text"
                    name="name"
                    required
                    placeholder="e.g. John Smith"
                    className="w-full rounded-xl border border-ink/20 bg-sand/20 py-2.5 pl-10 pr-4 text-xs font-semibold text-ink focus:border-nile focus:bg-white focus:outline-none focus:ring-2 focus:ring-nile/20"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1.5">
                {t('auth.email')}
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-muted rtl:left-auto rtl:right-3.5" />
                <input
                  type="email"
                  name="email"
                  required
                  placeholder="name@example.com"
                  className="w-full rounded-xl border border-ink/20 bg-sand/20 py-2.5 pl-10 pr-4 text-xs font-semibold text-ink focus:border-nile focus:bg-white focus:outline-none focus:ring-2 focus:ring-nile/20"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1.5">
                {t('auth.password')}
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-muted rtl:left-auto rtl:right-3.5" />
                <input
                  type="password"
                  name="password"
                  required
                  minLength={6}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-ink/20 bg-sand/20 py-2.5 pl-10 pr-4 text-xs font-semibold text-ink focus:border-nile focus:bg-white focus:outline-none focus:ring-2 focus:ring-nile/20"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-nile py-3 text-xs font-bold text-white shadow-md hover:bg-ink transition-colors disabled:opacity-50"
            >
              {busy ? t('auth.pleaseWait') : mode === 'login' ? t('auth.signInBtn') : t('auth.createBtn')}
            </button>
          </form>

          {/* Benefits Footer */}
          <div className="mt-8 border-t border-ink/10 pt-6">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted mb-2">
              {t('auth.benefitsTitle')}
            </p>
            <ul className="space-y-1.5 text-xs text-ink/80">
              <li className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                <span>{t('auth.b1')}</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                <span>{t('auth.b2')}</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                <span>{t('auth.b3')}</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </main>
  )
}
