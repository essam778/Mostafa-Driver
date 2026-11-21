import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { PhoneCall, Car } from 'lucide-react'
import { useI18n } from '../context/I18nContext'
import { supabase, cleanPhone } from '../lib/supabase'

interface FleetSectionProps {
  phone?: string | null
}

interface PhotoItem {
  id?: string
  url: string
  tag: string
  caption: string
}

export default function FleetSection({ phone = '201146075858' }: FleetSectionProps) {
  const { t, lang } = useI18n()
  const formattedPhone = cleanPhone(phone || '201146075858')
  const [photos, setPhotos] = useState<PhotoItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase
      .from('destinations')
      .select('id, name, badge, image_url, description')
      .ilike('slug', 'fleet-photo-%')
      .eq('is_active', true)
      .order('slug', { ascending: false })
      .then(
        ({ data }) => {
          if (data && data.length > 0) {
            const mapped = data
              .map((d) => ({
                id: d.id,
                url: d.image_url || '',
                tag: d.badge || 'Executive Fleet',
                caption: d.name || d.description || 'Submarina Modern Fleet',
              }))
              .filter((p) => p.url)
            setPhotos(mapped)
          } else {
            setPhotos([])
          }
          setLoading(false)
        },
        (err: unknown) => {
          console.warn('[FleetSection] Custom fleet photos load notice:', err)
          setPhotos([])
          setLoading(false)
        }
      )
  }, [])

  return (
    <section id="fleet" className="bg-sand/60 py-10 sm:py-20 px-4 sm:px-6 border-y border-ink/10 overflow-hidden">
      <div className="mx-auto max-w-[1280px]">
        {/* Section Header */}
        <div className="max-w-3xl mx-auto text-center mb-8 sm:mb-12">
          <p className="label text-nile">{t('fleet.badge')}</p>
          <h2 className="mt-2 text-2xl sm:text-4xl lg:text-5xl font-black leading-tight tracking-tight text-ink">
            {t('fleet.heading')}
          </h2>
          <p className="mt-2.5 sm:mt-4 text-xs sm:text-base text-muted leading-relaxed">
            {t('fleet.sub')}
          </p>
        </div>

        {/* Mobile Swipe Hint */}
        {photos.length > 1 && (
          <div className="flex sm:hidden items-center justify-center gap-1.5 text-[11px] font-bold text-nile mb-3">
            <span>{t('trips.swipePhotos')}</span>
          </div>
        )}

        {/* Fleet Photo Showcase with Mobile Horizontal Scrolling & Desktop Grid */}
        {loading ? (
          <div className="flex overflow-x-auto pb-4 gap-4 snap-x snap-mandatory sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:gap-6 sm:overflow-visible mb-10 sm:mb-12">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="shrink-0 w-[82vw] max-w-[320px] sm:w-auto sm:max-w-none snap-center aspect-[4/3] rounded-3xl bg-sand/80 animate-pulse border border-ink/10 flex items-center justify-center text-muted/40"
              >
                <Car className="h-8 w-8 animate-pulse" />
              </div>
            ))}
          </div>
        ) : photos.length > 0 ? (
          <div className="flex overflow-x-auto pb-4 gap-4 snap-x snap-mandatory sm:grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 sm:gap-6 sm:overflow-visible mb-10 sm:mb-12">
            {photos.map((item, idx) => (
              <div
                key={item.id || idx}
                className="shrink-0 w-[82vw] max-w-[320px] sm:w-auto sm:max-w-none snap-center group relative overflow-hidden rounded-3xl bg-ink shadow-lg aspect-[4/3] border border-ink/10"
              >
                <img
                  src={item.url}
                  alt={item.caption}
                  className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  loading="lazy"
                  decoding="async"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                <div className="absolute bottom-3.5 left-3.5 right-3.5 text-white">
                  <span className="inline-block rounded-full bg-nile px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow">
                    {item.tag}
                  </span>
                  <p className="mt-1 text-xs sm:text-sm font-bold leading-snug drop-shadow line-clamp-1">
                    {item.caption}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-3xl bg-white/80 border border-ink/10 p-8 sm:p-12 text-center max-w-xl mx-auto mb-10 shadow-xs">
            <Car className="mx-auto h-12 w-12 text-nile/50 mb-3" />
            <h3 className="text-base font-bold text-ink">
              {lang === 'ar' ? 'أسطول سياراتنا الخاص' : 'Executive Fleet Showcase'}
            </h3>
            <p className="text-xs sm:text-sm text-muted mt-1 leading-relaxed">
              {lang === 'ar'
                ? 'سيتم عرض صور أحدث سيارات الأسطول (سيدان، سيارات فاخرة، وتويوتا هايس) فور إضافتها من لوحة التحكم.'
                : 'Modern air-conditioned sedans, VIP executive cars, and spacious Toyota HiAce vans. Photos will appear here once added from the dashboard.'}
            </p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3.5 text-center">
          <Link
            to={`/${lang}/book`}
            className="inline-flex items-center gap-2 rounded-full bg-nile px-7 py-3 text-xs sm:text-sm font-bold text-white shadow-md hover:bg-ink transition-colors"
          >
            <span>{t('fleet.bookWith')}</span>
          </Link>
          <a
            href={`https://wa.me/${formattedPhone}?text=Hello%20Submarina%20Trips!%20I%20would%20like%20to%20inquire%20about%20your%20fleet%20and%20vehicles.`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-ink/20 bg-white px-6 py-3 text-xs sm:text-sm font-bold text-ink hover:bg-sand transition-colors shadow-sm"
          >
            <PhoneCall className="h-4 w-4 text-emerald-600" />
            <span>{t('fleet.whatsapp')}</span>
          </a>
        </div>
      </div>
    </section>
  )
}
