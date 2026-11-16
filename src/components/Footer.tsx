import { Link } from 'react-router-dom'
import {
  Car,
  MessageCircle,
  Phone,
  MapPin,
  Lock,
  ArrowUp,
} from 'lucide-react'
import { useI18n } from '../context/I18nContext'
import InstallPwaButton from './InstallPwaButton'

export default function Footer({ phone = '201000000000' }: { phone?: string }) {
  const { t, isRtl } = useI18n()
  const cleanPhone = phone.replace(/\D/g, '')

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <footer className="bg-gradient-to-b from-[#0b2a33] to-[#06171b] text-sand pt-10 sm:pt-16 pb-8 sm:pb-12 border-t border-white/10">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        {/* Main Footer Links */}
        <div className="grid gap-8 sm:gap-12 pb-8 sm:pb-12 lg:grid-cols-12">
          {/* Brand & Mission */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl overflow-hidden shadow-md">
                <img src="/favicon.svg" alt="Ride Luxor Logo" className="h-full w-full object-cover" />
              </div>
              <span className="text-2xl font-black text-white tracking-tight">Ride Luxor</span>
            </div>

            <p className="text-sm text-sand/80 max-w-sm leading-relaxed">
              {t('footer.mission')}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href={`https://wa.me/${cleanPhone}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-2 text-xs font-bold text-white hover:bg-emerald-600 transition-all shadow-md"
              >
                <MessageCircle className="h-4 w-4 fill-white" />
                <span>{t('footer.chat')}</span>
              </a>

              <a
                href={`tel:${cleanPhone}`}
                className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/20 transition-all border border-white/15"
              >
                <Phone className="h-3.5 w-3.5" />
                <span>{t('footer.call')}</span>
              </a>

              <InstallPwaButton className="bg-white/10 text-white border-white/20 hover:bg-white hover:text-ink" />
            </div>
          </div>

          {/* Popular Routes */}
          <div className="hidden md:block lg:col-span-4 space-y-3">
            <h5 className="text-xs font-black uppercase tracking-wider text-white">{t('footer.excursions')}</h5>
            <ul className="space-y-2 text-xs text-sand/80">
              <li>
                <a href="#trips" className="hover:text-white transition-colors">
                  {isRtl ? 'وادي الملوك ومعبد حتشبسوت' : 'Valley of the Kings & Hatshepsut Full Day'}
                </a>
              </li>
              <li>
                <a href="#trips" className="hover:text-white transition-colors">
                  {isRtl ? 'معابد الكرنك والأقصر (البر الشرقي)' : 'Karnak & Luxor East Bank Temples'}
                </a>
              </li>
              <li>
                <a href="#trips" className="hover:text-white transition-colors">
                  {isRtl ? 'الأقصر إلى أسوان عبر معبدي إدفو وكوم أمبو' : 'Luxor to Aswan via Edfu & Kom Ombo Temples'}
                </a>
              </li>
              <li>
                <a href="#trips" className="hover:text-white transition-colors">
                  {isRtl ? 'الأقصر إلى منتجعات الغردقة والجونة' : 'Luxor to Hurghada & El Gouna Red Sea Resorts'}
                </a>
              </li>
              <li>
                <a href="#trips" className="hover:text-white transition-colors">
                  {isRtl ? 'الأقصر إلى القاهرة وأهرامات الجيزة' : 'Luxor to Cairo / Giza Pyramids Express'}
                </a>
              </li>
              <li>
                <a href="#trips" className="hover:text-white transition-colors">
                  {isRtl ? 'رحلة دندرة (حتحور) وأبيدوس' : 'Dendera (Hathor) & Abydos Day Trip'}
                </a>
              </li>
              <li>
                <a href="#trips" className="hover:text-white transition-colors">
                  {isRtl ? 'توصيل واستقبال مطار الأقصر الدولي' : 'Luxor Airport (LXR) Door-to-Door Transfers'}
                </a>
              </li>
            </ul>
          </div>

          {/* Quick Navigation & Traveler portal */}
          <div className="hidden md:block lg:col-span-3 space-y-3">
            <h5 className="text-xs font-black uppercase tracking-wider text-white">{t('footer.navigation')}</h5>
            <ul className="space-y-2 text-xs text-sand/80">
              <li>
                <a href="#book" className="hover:text-white transition-colors">
                  {isRtl ? 'طلب مشوار خاص' : 'Request a Private Ride'}
                </a>
              </li>
              <li>
                <a href="#about" className="hover:text-white transition-colors">
                  {isRtl ? 'عن الكابتن مصطفى' : 'Meet Captain Mostafa'}
                </a>
              </li>
              <li>
                <a href="#reviews" className="hover:text-white transition-colors">
                  {isRtl ? 'تقييمات المسافرين' : 'Traveler Reviews'}
                </a>
              </li>
              <li>
                <Link to="/my-trips" className="hover:text-white transition-colors">
                  {isRtl ? 'لوحة حجوزاتي' : 'My Bookings Hub'}
                </Link>
              </li>
              <li>
                <Link to="/auth" className="hover:text-white transition-colors">
                  {isRtl ? 'تسجيل الدخول / حساب جديد' : 'Sign In / Register'}
                </Link>
              </li>
            </ul>

            <div className="pt-3">
              <div className="flex items-center gap-1.5 text-xs text-sand/80">
                <MapPin className="h-3.5 w-3.5 text-nile" />
                <span>{t('footer.base')}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-sand/70">
          <p>© {new Date().getFullYear()} {t('footer.rights')}</p>

          <div className="flex flex-wrap items-center justify-center gap-6">
            <button
              onClick={scrollToTop}
              className="inline-flex items-center gap-1.5 text-sand/70 hover:text-white transition-colors"
            >
              <span>{t('footer.backToTop')}</span>
              <ArrowUp className="h-3.5 w-3.5" />
            </button>

            {/* Subtle, discreet link for Captain Admin */}
            <Link
              to="/admin"
              className="inline-flex items-center gap-1 text-[11px] text-sand/70 hover:text-sand/90 transition-colors"
              title="Admin & Fleet Portal"
            >
              <Lock className="h-3 w-3" />
              <span>{t('footer.adminAccess')}</span>
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}

