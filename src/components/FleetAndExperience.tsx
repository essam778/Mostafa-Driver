import { PhoneCall } from 'lucide-react'
import { useI18n } from '../context/I18nContext'

interface FleetAndExperienceProps {
  phone?: string | null
}

const TOURIST_EXCURSION_PHOTOS = [
  {
    url: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=800&q=75',
    tagKey: 'fleet.photo1.tag',
    captionKey: 'fleet.photo1.caption',
  },
  {
    url: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=800&q=75',
    tagKey: 'fleet.photo2.tag',
    captionKey: 'fleet.photo2.caption',
  },
  {
    url: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=75',
    tagKey: 'fleet.photo3.tag',
    captionKey: 'fleet.photo3.caption',
  },
  {
    url: 'https://images.unsplash.com/photo-1568322445389-f64ac2515020?auto=format&fit=crop&w=800&q=75',
    tagKey: 'nav.excursions',
    captionKey: 'hero.sub',
  },
  {
    url: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=800&q=75',
    tagKey: 'fleet.badge',
    captionKey: 'hero.explore',
  },
  {
    url: 'https://images.unsplash.com/photo-1506197603052-3cc9c3a201bd?auto=format&fit=crop&w=800&q=75',
    tagKey: 'trips.tabIntercity',
    captionKey: 'fleet.heading',
  },
]

export default function FleetAndExperience({ phone = '201098459135' }: FleetAndExperienceProps) {
  const { t } = useI18n()
  const cleanPhone = (phone || '201098459135').replace(/\D/g, '')

  return (
    <section id="fleet" className="bg-sand/70 py-10 sm:py-20 px-4 sm:px-6 border-y border-ink/10 overflow-hidden">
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

        {/* Tourist with Cars & Excursions Photo Showcase (Horizontal swipe on mobile, 3-col grid on desktop) */}
        <div className="flex sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 overflow-x-auto sm:overflow-visible pb-4 sm:pb-0 snap-x snap-mandatory no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 mb-10 sm:mb-12">
          {TOURIST_EXCURSION_PHOTOS.map((item, idx) => (
            <div
              key={idx}
              className="group relative overflow-hidden rounded-3xl bg-ink shadow-lg aspect-[4/3] border border-ink/10 w-[82vw] max-w-[320px] sm:w-auto shrink-0 sm:shrink snap-center"
            >
              <img
                src={item.url}
                alt={t(item.captionKey)}
                className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                loading="lazy"
                decoding="async"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 text-white">
                <span className="inline-block rounded-full bg-nile px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow">
                  {t(item.tagKey)}
                </span>
                <p className="mt-1 text-sm font-bold leading-snug drop-shadow line-clamp-1">{t(item.captionKey)}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3.5 text-center">
          <a
            href="#book"
            className="inline-flex items-center gap-2 rounded-full bg-nile px-7 py-3 text-xs sm:text-sm font-bold text-white shadow-md hover:bg-ink transition-colors"
          >
            <span>{t('fleet.bookWith')}</span>
          </a>
          <a
            href={`https://wa.me/${cleanPhone}?text=Hello%20Submarina%20Trips!%20I%20would%20like%20to%20inquire%20about%20a%20private%20transfer.`}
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
