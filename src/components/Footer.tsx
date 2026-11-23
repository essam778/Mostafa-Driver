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
            <Link to="/" className="inline-flex items-center gap-2.5">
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
          </div>

          {/* Quick Links */}
          <div className="col-span-1">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-3">
              {t('footer.exploreTitle')}
            </h3>
            <ul className="space-y-2 text-xs">
              <li>
                <a href="/#trips" className="hover:text-white transition-colors">
                  {t('nav.trips')}
                </a>
              </li>
              <li>
                <a href="/#fleet" className="hover:text-white transition-colors">
                  {t('nav.fleet')}
                </a>
              </li>
              <li>
                <a href="/#reviews" className="hover:text-white transition-colors">
                  {t('nav.reviews')}
                </a>
              </li>
              <li>
                <a href="/#book" className="hover:text-white transition-colors">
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
              <li className="flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                <a
                  href={`https://wa.me/${cleanPhone}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors truncate"
                >
                  WhatsApp
                </a>
              </li>
              <li className="flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                <a href={`mailto:${APP_CONFIG.supportEmail}`} className="hover:text-white transition-colors truncate">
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
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-white/20 transition-all border border-white/10"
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
          <p className="text-[11px]">{t('footer.rights')}</p>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-[11px]">
            <span>submarinatrips.com</span>
            <span>·</span>
            <Link to={`/${lang}/privacy`} className="hover:text-white underline transition-colors">
              {lang === 'ar' ? 'سياسة الخصوصية' : 'Privacy Policy'}
            </Link>
            <span>·</span>
            <Link to={`/${lang}/terms`} className="hover:text-white underline transition-colors">
              {lang === 'ar' ? 'شروط الخدمة' : 'Terms of Service'}
            </Link>
            <span>·</span>
            <span>{t('footer.cashRates')}</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
