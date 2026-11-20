import { useState, useMemo, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { supabase, Destination } from '../lib/supabase'
import { STATIC_TRIPS, TripCard } from '../data/trips'
import { getLocalizedTrip } from '../data/tripTranslations'
import { useI18n } from '../context/I18nContext'
import {
  Car,
  ArrowRight,
  ShieldCheck,
  MapPin,
} from 'lucide-react'

interface TripsSectionProps {
  onSelectTrip?: (trip: TripCard) => void
}

export default function TripsSection({ onSelectTrip }: TripsSectionProps) {
  const { t, lang, isRtl } = useI18n()
  const [dbTrips, setDbTrips] = useState<Destination[]>([])

  useEffect(() => {
    supabase
      .from('destinations')
      .select('*')
      .not('slug', 'ilike', 'tourist-photo-%')
      .not('slug', 'ilike', 'fleet-photo-%')
      .then(
        ({ data, error }) => {
          if (error) {
            console.warn('[TripsSection] Destinations load notice:', error)
            return
          }
          if (data && data.length > 0) setDbTrips(data as Destination[])
        },
        (err: unknown) => {
          console.warn('[TripsSection] Custom destinations load notice:', err)
        }
      )
  }, [])

  // Merge static trips with any admin database edits / overrides AND any new custom routes
  const mergedTrips = useMemo(() => {
    // 1. Static trips with database overrides
    const staticMerged = STATIC_TRIPS.map((st) => {
      const override = dbTrips.find((d) => d.slug === st.id)
      if (!override) return st
      return {
        ...st,
        title: override.name || st.title,
        description: override.description || st.description,
        imageUrl: override.image_url || st.imageUrl,
        badge: override.badge || st.badge,
        category: (override.category as any) || st.category,
        allowRoundTrip: override.allow_roundtrip != null ? Boolean(override.allow_roundtrip) : st.allowRoundTrip,
        sedanPrice: {
          oneWay: Number(override.price_usd || override.est_price_egp || st.sedanPrice.oneWay),
          roundTrip: override.roundtrip_price_usd ? Number(override.roundtrip_price_usd) : st.sedanPrice.roundTrip,
        },
        luxuryPrice: override.luxury_price_usd
          ? {
              oneWay: Number(override.luxury_price_usd),
              roundTrip: st.luxuryPrice?.roundTrip,
            }
          : st.luxuryPrice,
        hiacePrice: override.hiace_price_usd
          ? {
              oneWay: Number(override.hiace_price_usd),
              roundTrip: st.hiacePrice?.roundTrip,
            }
          : st.hiacePrice,
        translations: (override as any).translations,
      }
    })

    // 2. NEW custom routes from database that are not in STATIC_TRIPS
    const staticSlugs = new Set(STATIC_TRIPS.map((st) => st.id))
    const customRoutes: TripCard[] = dbTrips
      .filter((d) => !staticSlugs.has(d.slug) && d.is_active !== false)
      .map((d) => {
        const sPrice = Number(d.price_usd || d.est_price_egp || 50)
        const rtPrice = d.roundtrip_price_usd ? Number(d.roundtrip_price_usd) : Math.round(sPrice * 1.85)
        const luxPrice = d.luxury_price_usd ? Number(d.luxury_price_usd) : Math.round(sPrice * 1.25)
        const hiacePrice = d.hiace_price_usd ? Number(d.hiace_price_usd) : Math.round(sPrice * 1.25)

        return {
          id: d.slug,
          slug: d.slug,
          title: d.name,
          pickup: d.pickup_default || 'Luxor',
          dropoff: d.dropoff_default || 'Destination',
          duration: d.duration || 'Flexible',
          distance: d.distance || 'Comfortable transfer',
          category: (d.category as any) || 'intercity',
          badge: d.badge || 'Popular Route',
          description: d.description || '',
          imageUrl: d.image_url || '/images/hero-1.webp',
          allowRoundTrip: d.allow_roundtrip ?? true,
          sedanPrice: {
            oneWay: sPrice,
            roundTrip: rtPrice,
          },
          luxuryPrice: {
            oneWay: luxPrice,
            roundTrip: Math.round(luxPrice * 1.85),
          },
          hiacePrice: {
            oneWay: hiacePrice,
            roundTrip: Math.round(hiacePrice * 1.85),
          },
          highlights: [
            'Complimentary "Meet & Greet"',
            'Freezing air conditioning & chilled bottled water',
            'Licensed executive chauffeur',
            'Door-to-door private hotel transfer'
          ],
          translations: (d as any).translations,
          dbId: d.id,
        }
      })

    return [...staticMerged, ...customRoutes]
  }, [dbTrips])

  // Localize all trips into the current user language
  const localizedTrips = useMemo(
    () => mergedTrips.map((tr) => getLocalizedTrip(tr, lang)),
    [mergedTrips, lang]
  )

  // Three Actual Distinct Groups
  const intercityTrips = useMemo(
    () => localizedTrips.filter((t) => t.category === 'intercity'),
    [localizedTrips]
  )
  const airportTrips = useMemo(
    () => localizedTrips.filter((t) => t.category === 'airport'),
    [localizedTrips]
  )
  const excursionTrips = useMemo(
    () => localizedTrips.filter((t) => t.category === 'excursion'),
    [localizedTrips]
  )

  // Render Single Trip Card (Regular vs VIP Over-Day Luxury Style)
  const renderCard = (trip: TripCard, isVipOverDay = false) => {
    const isBalloon = trip.id === 'luxor-hot-air-balloon'

    return (
      <article
        key={trip.id}
        className={`group flex flex-col overflow-hidden rounded-3xl transition-all duration-300 hover:-translate-y-1 w-[85vw] sm:w-auto max-w-[340px] sm:max-w-none shrink-0 sm:shrink snap-start ${
          isVipOverDay
            ? 'border-2 border-amber-400/90 bg-gradient-to-b from-amber-500/[0.04] via-white to-white shadow-[0_10px_30px_rgba(245,158,11,0.18)] hover:shadow-[0_16px_45px_rgba(245,158,11,0.3)] hover:border-amber-400'
            : 'border border-ink/10 bg-white shadow-sm hover:shadow-xl hover:border-nile/40'
        }`}
      >
        {/* Image Banner */}
        <Link
          to={`/${lang}/trips/${trip.slug}`}
          className="block relative h-48 sm:h-52 w-full overflow-hidden bg-ink/20"
          aria-label={`View full details for ${trip.title}`}
        >
          <img
            src={trip.imageUrl}
            alt={trip.title}
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            loading="lazy"
            decoding="async"
            width="600"
            height="340"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />

          {/* Badges */}
          <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2 pointer-events-none">
            {isVipOverDay ? (
              <span className="rounded-full bg-gradient-to-r from-amber-600 to-amber-500 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-white shadow-md">
                {lang === 'ar' ? 'جولة VIP فاخرة' : 'VIP EXCURSION'}
              </span>
            ) : trip.badge ? (
              <span className="rounded-full bg-nile px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-md">
                {trip.badge}
              </span>
            ) : <span />}

            {trip.category === 'airport' && (
              <span className="rounded-full bg-black/60 backdrop-blur-md px-2.5 py-0.5 text-[10px] font-semibold text-amber-300 flex items-center gap-1 border border-white/10 shadow">
                <ShieldCheck className="h-3 w-3 text-amber-400" />
                <span>{t('trips.meetAndGreet')}</span>
              </span>
            )}
          </div>
        </Link>

        {/* Card Body */}
        <div className="flex flex-1 flex-col p-4 sm:p-6">
          {/* Route Points */}
          <div className={`flex items-center gap-1.5 text-xs font-bold ${isVipOverDay ? 'text-amber-800' : 'text-nile'}`}>
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {trip.pickup} {isRtl ? '←' : '→'} {trip.dropoff}
            </span>
          </div>

          {/* Title */}
          <h3 className="mt-1.5 text-lg sm:text-xl font-black leading-snug text-ink">
            <Link
              to={`/${lang}/trips/${trip.slug}`}
              className={`${isVipOverDay ? 'hover:text-amber-700' : 'hover:text-nile'} transition-colors`}
              aria-label={`View full details for ${trip.title}`}
            >
              {trip.title}
            </Link>
          </h3>

          {/* Description */}
          <p className="mt-1.5 text-xs text-muted leading-relaxed line-clamp-2">
            {trip.description}
          </p>

          {/* Highlights / Landmarks List if available */}
          {((trip.landmarks && trip.landmarks.length > 0) || (trip.highlights && trip.highlights.length > 0)) && (
            <div className={`mt-3 rounded-2xl p-3 border ${isVipOverDay ? 'bg-amber-500/10 border-amber-300/30' : 'bg-sand/40 border-ink/5'}`}>
              <p className={`text-[10px] font-bold uppercase tracking-wider mb-1.5 ${isVipOverDay ? 'text-amber-900' : 'text-nile'}`}>
                {trip.landmarks && trip.landmarks.length > 0
                  ? t('trips.includedLandmarks')
                  : (lang === 'ar' ? 'أبرز مميزات التجربة' : 'Included Highlights')}
              </p>
              <ul className="space-y-1 text-xs text-ink/80">
                {(trip.landmarks && trip.landmarks.length > 0 ? trip.landmarks : trip.highlights)
                  ?.slice(0, 3)
                  .map((item, idx) => (
                    <li key={idx} className="flex items-center gap-1.5">
                      <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${isVipOverDay ? 'bg-amber-500' : 'bg-nile'}`} />
                      <span className="truncate">{item}</span>
                    </li>
                  ))}
              </ul>
            </div>
          )}

          {/* Vehicle Options in USD OR Per-Person Experience Inclusions */}
          {trip.isPerPerson ? (
            <div className={`mt-3 rounded-2xl p-3 border text-xs space-y-1.5 ${isVipOverDay ? 'bg-amber-500/[0.08] border-amber-400/40 text-amber-950' : 'bg-sand/30 border-ink/5 text-ink'}`}>
              <div className="flex items-center justify-between font-bold">
                <span className="text-[11px] uppercase tracking-wider text-amber-900 font-extrabold">
                  {lang === 'ar' ? 'تذكرة الطيران والانتقالات' : 'Flight Ticket & Transfers'}
                </span>
                <span className="font-black text-amber-900">${trip.perPersonRate || trip.sedanPrice.oneWay} USD</span>
              </div>
              <div className="space-y-1 text-[11px] text-ink/75 pt-1.5 border-t border-amber-300/40">
                <div className="flex items-center justify-between">
                  <span>{lang === 'ar' ? 'انتقال الفندق / الكروز' : 'Hotel / Cruise Transfers'}</span>
                  <span className="font-bold text-emerald-700">{lang === 'ar' ? 'مشمول مجاناً' : 'Included'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>{lang === 'ar' ? 'شاي وقهوة وضيافة الفجر' : 'Dawn Tea & Refreshments'}</span>
                  <span className="font-bold text-emerald-700">{lang === 'ar' ? 'مشمول مجاناً' : 'Included'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>{lang === 'ar' ? 'شهادة طيران معتمدة' : 'Flight Certificate'}</span>
                  <span className="font-bold text-emerald-700">{lang === 'ar' ? 'مشمولة مجاناً' : 'Included'}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-4 space-y-1.5 text-xs">
              {/* Sedan */}
              <div className="flex items-center justify-between">
                <span className="font-semibold text-ink flex items-center gap-1.5">
                  <Car className="h-3.5 w-3.5 text-nile" />
                  <span>{t('trips.sedan')}</span>
                </span>
                <div className="text-right">
                  <span className="font-black text-ink">${trip.sedanPrice.oneWay}</span>
                  {trip.allowRoundTrip && trip.sedanPrice.roundTrip && (
                    <span className="text-[10px] text-muted ml-1.5 rtl:ml-0 rtl:mr-1.5">
                      ({t('trips.roundTripLabel')}: ${trip.sedanPrice.roundTrip})
                    </span>
                  )}
                </div>
              </div>

              {/* Luxury Car */}
              {trip.luxuryPrice && (
                <div className="flex items-center justify-between pt-1 border-t border-ink/5">
                  <span className="font-semibold text-ink flex items-center gap-1.5">
                    <Car className="h-3.5 w-3.5 text-nile" />
                    <span>{t('trips.luxury')}</span>
                  </span>
                  <div className="text-right">
                    <span className="font-black text-ink">${trip.luxuryPrice.oneWay}</span>
                    {trip.allowRoundTrip && trip.luxuryPrice.roundTrip && (
                      <span className="text-[10px] text-muted ml-1.5 rtl:ml-0 rtl:mr-1.5">
                        ({t('trips.roundTripLabel')}: ${trip.luxuryPrice.roundTrip})
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* HiAce Van */}
              {trip.hiacePrice && (
                <div className="flex items-center justify-between pt-1 border-t border-ink/5">
                  <span className="font-semibold text-ink flex items-center gap-1.5">
                    <Car className="h-3.5 w-3.5 text-nile" />
                    <span>{t('trips.hiace')}</span>
                  </span>
                  <div className="text-right">
                    <span className="font-black text-ink">${trip.hiacePrice.oneWay}</span>
                    {trip.allowRoundTrip && trip.hiacePrice.roundTrip && (
                      <span className="text-[10px] text-muted ml-1.5 rtl:ml-0 rtl:mr-1.5">
                        ({t('trips.roundTripLabel')}: ${trip.hiacePrice.roundTrip})
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Bottom Action & Pricing bar */}
          <div className="mt-auto pt-4 border-t border-ink/10 flex items-center justify-between gap-2">
            <div className="shrink-0 min-w-0">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">
                {isBalloon ? (lang === 'ar' ? 'سعر الفرد' : 'Per Person') : t('trips.estimated')}
              </span>
              <div className="flex items-baseline gap-1 whitespace-nowrap">
                <span className={`text-xl font-black ${isVipOverDay ? 'text-amber-900' : 'text-ink'}`}>
                  ${trip.sedanPrice.oneWay}
                </span>
                <span className="text-[11px] font-bold text-muted">
                  USD
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <Link
                to={`/${lang}/trips/${trip.slug}`}
                className="inline-flex h-10 min-h-[40px] items-center justify-center rounded-xl bg-sand/80 px-2.5 sm:px-3 text-xs font-bold text-ink hover:bg-sand transition-all border border-ink/10 whitespace-nowrap shrink-0"
                aria-label={`View full details for ${trip.title}`}
              >
                {t('trips.details')}
              </Link>
              <Link
                to={`/${lang}/book?trip=${trip.slug}`}
                className={`inline-flex h-10 min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-3 sm:px-4 text-xs font-bold text-white transition-all shadow-md whitespace-nowrap shrink-0 ${
                  isVipOverDay
                    ? 'bg-gradient-to-r from-amber-600 via-amber-500 to-amber-700 hover:from-ink hover:to-ink shadow-amber-600/25'
                    : 'bg-nile hover:bg-ink'
                }`}
                aria-label={`Book trip ${trip.title}`}
              >
                <span className="whitespace-nowrap">{isBalloon ? (lang === 'ar' ? 'احجز الآن' : 'Book Now') : t('trips.bookBtn')}</span>
                <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180 shrink-0" />
              </Link>
            </div>
          </div>
        </div>
      </article>
    )
  }

  return (
    <section id="trips" className="py-12 sm:py-24 px-4 sm:px-6 bg-paper">
      <div className="mx-auto max-w-[1280px] space-y-16 sm:space-y-24">
        {/* Main Section Header */}
        <div className="max-w-3xl pb-6 border-b border-ink/10">
          <p className="label text-nile">{t('trips.label')}</p>
          <h2 className="mt-1.5 text-2xl sm:text-4xl lg:text-5xl font-black leading-tight text-ink">
            {t('trips.heading')}
          </h2>
        </div>

        {/* ========================================================================= */}
        {/* GROUP 1: INTERCITY ROUTES (الرحلات بين المدن) */}
        {/* ========================================================================= */}
        <div id="intercity-routes" className="space-y-6 scroll-mt-24">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-ink/10">
            <div>
              <h3 className="text-2xl sm:text-3xl font-black text-ink tracking-tight">
                {t('trips.tabIntercity')}
              </h3>
              <p className="mt-1 text-xs sm:text-sm text-muted">
                {lang === 'ar'
                  ? 'تنقلات خاصة ومريحة بين مدن مصر الأثرية والساحلية مع إمكانية التوقف للزيارة.'
                  : "Private long-distance transfers between Egypt's ancient and coastal cities with scenic stops."}
              </p>
            </div>
            <span className="text-xs font-bold text-nile bg-nile/10 px-3.5 py-1.5 rounded-full self-start sm:self-auto shrink-0">
              {intercityTrips.length} {lang === 'ar' ? 'رحلات' : 'Routes'}
            </span>
          </div>

          {/* Cards: Horizontal scroll on mobile, responsive grid on desktop */}
          <div className="flex sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-8 overflow-x-auto sm:overflow-visible pb-5 pt-1 sm:pb-0 sm:pt-0 snap-x snap-mandatory no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
            {intercityTrips.map((trip) => renderCard(trip, false))}
            <div className="w-2 shrink-0 sm:hidden" aria-hidden="true" />
          </div>
        </div>

        {/* ========================================================================= */}
        {/* GROUP 2: AIRPORT TRANSFERS (استقبال وتوصيل المطارات) */}
        {/* ========================================================================= */}
        <div id="airport-transfers" className="space-y-6 scroll-mt-24">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-ink/10">
            <div>
              <h3 className="text-2xl sm:text-3xl font-black text-ink tracking-tight">
                {t('trips.tabAirports')}
              </h3>
              <p className="mt-1 text-xs sm:text-sm text-muted">
                {lang === 'ar'
                  ? 'استقبال VIP مجاني بصالات الوصول، ومتابعة مواعيد الرحلات الجوية، والتوصيل المباشر للفندق.'
                  : 'Complimentary "Meet & Greet" at terminal halls, flight monitoring, and direct hotel links.'}
              </p>
            </div>
            <span className="text-xs font-bold text-nile bg-nile/10 px-3.5 py-1.5 rounded-full self-start sm:self-auto shrink-0">
              {airportTrips.length} {lang === 'ar' ? 'رحلات' : 'Routes'}
            </span>
          </div>

          {/* Cards: Horizontal scroll on mobile, responsive grid on desktop */}
          <div className="flex sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-8 overflow-x-auto sm:overflow-visible pb-5 pt-1 sm:pb-0 sm:pt-0 snap-x snap-mandatory no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
            {airportTrips.map((trip) => renderCard(trip, false))}
            <div className="w-2 shrink-0 sm:hidden" aria-hidden="true" />
          </div>
        </div>

        {/* ========================================================================= */}
        {/* GROUP 3: DAY EXCURSIONS / OVER-DAY (رحلات الأوفر داي VIP الفاخرة) */}
        {/* ========================================================================= */}
        <div id="day-excursions" className="space-y-6 scroll-mt-24">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-ink/10">
            <div>
              <h3 className="text-2xl sm:text-3xl font-black text-ink tracking-tight">
                {t('trips.tabExcursions')}
              </h3>
              <p className="mt-1 text-xs sm:text-sm text-muted">
                {lang === 'ar'
                  ? 'جولات سياحية خاصة ليوم كامل تشمل المعابد الأثرية، البر الغربي والشرقي، ورحلات البالون الطائر عند الشروق.'
                  : 'Full-day private sightseeing circuits, East & West Banks, ancient temples, and sunrise balloon flights.'}
              </p>
            </div>
            <span className="text-xs font-bold text-nile bg-nile/10 px-3.5 py-1.5 rounded-full self-start sm:self-auto shrink-0">
              {excursionTrips.length} {lang === 'ar' ? 'رحلات' : 'Tours'}
            </span>
          </div>

          {/* Cards: Horizontal scroll on mobile, responsive grid on desktop with VIP Golden Styling */}
          <div className="flex sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-8 overflow-x-auto sm:overflow-visible pb-5 pt-1 sm:pb-0 sm:pt-0 snap-x snap-mandatory no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
            {excursionTrips.map((trip) => renderCard(trip, true))}
            <div className="w-2 shrink-0 sm:hidden" aria-hidden="true" />
          </div>
        </div>
      </div>
    </section>
  )
}
