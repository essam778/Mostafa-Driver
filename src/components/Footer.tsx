import { Link } from 'react-router-dom'
import { Compass, ShieldCheck, Mail, Phone, ExternalLink } from 'lucide-react'
import { useI18n } from '../context/I18nContext'
import InstallPwaButton from './InstallPwaButton'
import { APP_CONFIG } from '../lib/config'

export default function Footer({ phone }: { phone?: string | null }) {
  const { t, lang, isRtl } = useI18n()
  const displayPhone = phone || APP_CONFIG.driverPhoneDisplay
  const cleanPhone = (phone || APP_CONFIG.driverPhone).replace(/\D/g, '')

  return (
    <footer className="bg-ink text-sand/80 py-8 sm:pt-16 sm:pb-12 px-4 sm:px-6 border-t border-white/10">
      <div className="mx-auto max-w-[1280px]">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-10 pb-8 sm:pb-12 border-b border-white/10">
          
          {/* Brand & Mission */}
          <div className="col-span-2 lg:col-span-1 space-y-3">
            <Link to={`/${lang}`} className="inline-flex items-center gap-2.5">
              <img
                src="/logo.webp"
                alt="Submarina Trips"
                width="36"
                height="36"
                className="h-8 sm:h-9 w-auto object-contain rounded-lg"
              />
              <div>
                <span className="text-lg sm:text-xl font-black text-white tracking-tight block leading-none">
                  Submarina Trips
                </span>
                <span className="text-[10px] text-sand/60 font-medium">submarinatrips.com</span>
              </div>
            </Link>
            <p className="text-xs text-sand/70 leading-relaxed max-w-sm">
              {t('footer.aboutDesc')}
            </p>
            <div className="flex items-center gap-2 pt-0.5 text-xs text-sand/90">
              <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
              <span>{t('footer.license')}</span>
            </div>

            {/* Official Social Channels */}
            <div className="flex items-center gap-2 pt-2">
              <a
                href="https://www.instagram.com/submarine.tours?bqrl=MXR0YW9hejhwcHkxdg=="
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Follow Submarina Trips on Instagram"
                className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-sand hover:bg-gradient-to-tr hover:from-amber-500 hover:via-rose-500 hover:to-purple-600 hover:text-white transition-all shadow-xs"
              >
                <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                </svg>
              </a>
              <a
                href="https://www.tiktok.com/@submarine.tours"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Follow Submarina Trips on TikTok"
                className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-sand hover:bg-black hover:text-white transition-all shadow-xs"
              >
                <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.24 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
                </svg>
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="col-span-1">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-3">
              {t('footer.exploreTitle')}
            </h3>
            <ul className="space-y-2 text-xs">
              <li>
                <a href={`/${lang}#trips`} className="hover:text-white transition-colors">
                  {t('nav.trips')}
                </a>
              </li>
              <li>
                <a href={`/${lang}#fleet`} className="hover:text-white transition-colors">
                  {t('nav.fleet')}
                </a>
              </li>
              <li>
                <a href={`/${lang}#reviews`} className="hover:text-white transition-colors">
                  {t('nav.reviews')}
                </a>
              </li>
              <li>
                <a href={`/${lang}#book`} className="hover:text-white transition-colors">
                  {t('nav.bookNow')}
                </a>
              </li>
            </ul>
          </div>

          {/* Direct Contact & Support */}
          <div className="col-span-1">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-3">
              {t('footer.supportTitle')}
            </h3>
            <ul className="space-y-2 text-xs">
              <li className="flex min-w-0 items-center gap-1.5">
                <Phone className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                <a
                  href={`https://wa.me/${cleanPhone}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-w-0 truncate transition-colors hover:text-white"
                >
                  WhatsApp
                </a>
              </li>
              <li className="flex min-w-0 items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                <a href={`mailto:${APP_CONFIG.supportEmail}`} className="min-w-0 truncate transition-colors hover:text-white">
                  {APP_CONFIG.supportEmail}
                </a>
              </li>
              <li className="text-[10px] sm:text-[11px] text-sand/60">
                {t('footer.operating247')}
              </li>
            </ul>
          </div>

          {/* Account & App */}
          <div className="col-span-2 lg:col-span-1">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-3">
              {t('footer.portalTitle')}
            </h3>
            <div className="flex flex-wrap sm:flex-col items-center sm:items-start gap-2.5">
              <Link
                to="/login"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-white/20 transition-all border border-white/10"
              >
                <span>{t('footer.portalLogin')}</span>
                <ExternalLink className="h-3 w-3" />
              </Link>
              <InstallPwaButton />
            </div>
          </div>

        </div>

        {/* Bottom Rights */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs text-sand/60">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-[11px]">
            <p>{t('footer.rights')}</p>
            <span className="hidden sm:inline">·</span>
            <span className="inline-flex items-center gap-1.5">
              <span>{t('footer.designBy')}</span>
              <a
                href="https://essam-hisham.vercel.app/"
                target="_blank"
                rel="noopener noreferrer"
                dir="ltr"
                className="font-semibold text-amber-300 hover:text-amber-200 underline-offset-4 hover:underline transition-colors"
              >
                Essam Hisham
              </a>
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2 sm:gap-3 text-[11px]">
            <span>submarinatrips.com</span>
            <span>·</span>
            <Link to={`/${lang}/privacy`} className="hover:text-white underline transition-colors">
              {t('footer.privacy')}
            </Link>
            <span>·</span>
            <Link to={`/${lang}/terms`} className="hover:text-white underline transition-colors">
              {t('footer.terms')}
            </Link>
            <span>·</span>
            <span>{t('footer.cashRates')}</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
