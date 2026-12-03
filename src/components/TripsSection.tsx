import { useState, useMemo, useEffect } from 'react'
import { Link } from 'react-router-dom'
import type { Destination } from '../lib/types'
import { resolveDriverPhone } from '../lib/types'
import { fetchDestinations } from '../lib/publicApi'
import type { TripCard } from '../data/trips'
import { getLocalizedTrip } from '../data/tripTranslations'
import { useI18n } from '../context/I18nContext'
import { buildTripCard, filterActiveDestinations } from '../lib/destinations'
import { getAnchorPriceUsd, getDiscountBadgeLabel } from '../lib/tripPricing'
import {
  Car,
  ArrowRight,
  ShieldCheck,
  MapPin,
  MessageCircle,
  AlertCircle,
  Wifi,
} from 'lucide-react'

export default function TripsSection() {
  const { t, lang, isRtl } = useI18n()
  const [dbTrips, setDbTrips] = useState<Destination[] | null>(null)
  const [dbError, setDbError] = useState(false)
  const driverPhone = resolveDriverPhone()

  useEffect(() => {
    fetchDestinations()
      .then((data) => {
        setDbTrips(filterActiveDestinations(data))
      })
      .catch((err: unknown) => {
        console.warn('[TripsSection] Custom destinations load notice:', err)
        setDbError(true)
      })
  }, [])

  // Build unified trip cards strictly from the DB destinations rows
  const mergedTrips = useMemo(() => {
    if (!dbTrips) return []
    return dbTrips.map(buildTripCard)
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

  const renderTripCard = (trip: TripCard) => {
    const isVipOverDay = trip.category === 'excursion'
    const isBalloon = trip.slug === 'luxor-hot-air-balloon'
    const anchorPrice =
      trip.fromPrice != null
        ? getAnchorPriceUsd(trip.fromPrice, trip.discountPercent)
        : null
    const discountBadgeLabel = getDiscountBadgeLabel(
      trip.discountPercent,
      trip.discountBadge,
      t('booking.discountBadgeDefault')
    )

    return (
      <article
        key={trip.id}
        className={`group relative flex flex-col overflow-hidden rounded-3xl bg-white transition-all duration-300 hover:-translate-y-1 hover:shadow-xl w-[84vw] max-w-[340px] shrink-0 snap-start md:w-auto md:max-w-none ${
          isVipOverDay
            ? 'border-2 border-amber-400/80 shadow-amber-500/10'
            : 'border border-ink/10 shadow-sm'
        }`}
      >
        {/* Top Image Preview & Category Badge */}
        <Link
          to={`/${lang}/trips/${trip.slug}`}
          className="relative h-48 sm:h-52 w-full overflow-hidden bg-sand/30 block cursor-pointer"
          aria-label={`${trip.title}${discountBadgeLabel ? `, ${discountBadgeLabel}` : ''} - ${t('trips.details')}`}
        >
          <img
            src={trip.imageUrl}
            alt=""
            aria-hidden="true"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
            decoding="async"
            width="600"
            height="340"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
          {discountBadgeLabel && (
            <span className="absolute bottom-3 end-3 rounded-full bg-amber-400 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-amber-950 shadow-md">
              {discountBadgeLabel}
            </span>
          )}

          {/* Badges */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap items-center justify-between gap-1.5">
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
            <span className="min-w-0 truncate">
              {trip.pickup} {isRtl ? '←' : '→'} {trip.dropoff}
            </span>
          </div>

          {/* Title */}
          <h3 className="mt-1.5 text-lg sm:text-xl font-black leading-snug text-ink">
            <Link
              to={`/${lang}/trips/${trip.slug}`}
              className={`${isVipOverDay ? 'hover:text-amber-700' : 'hover:text-nile'} transition-colors`}
              aria-label={trip.title}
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
                      <span className="min-w-0 truncate">{item}</span>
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
                <span className="font-black text-amber-900">${trip.fromPrice} USD</span>
              </div>
              <div className="space-y-1 text-[11px] text-ink/75 pt-1.5 border-t border-amber-300/40">
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                  <span>{lang === 'ar' ? 'انتقال الفندق / الكروز' : 'Hotel / Cruise Transfers'}</span>
                  <span className="font-bold text-emerald-700">{lang === 'ar' ? 'مشمول مجاناً' : 'Included'}</span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                  <span>{lang === 'ar' ? 'شاي وقهوة وضيافة الفجر' : 'Dawn Tea & Refreshments'}</span>
                  <span className="font-bold text-emerald-700">{lang === 'ar' ? 'مشمول مجاناً' : 'Included'}</span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                  <span>{lang === 'ar' ? 'شهادة طيران معتمدة' : 'Flight Certificate'}</span>
                  <span className="font-bold text-emerald-700">{lang === 'ar' ? 'مشمولة مجاناً' : 'Included'}</span>
                </div>
              </div>
            </div>
          ) : trip.isBookable ? (
            <div className="mt-4 space-y-1.5 text-xs">
              {/* Sedan */}
              {trip.pricing?.vehicles.sedan && (
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                  <span className="font-semibold text-ink flex items-center gap-1.5">
                    <Car className="h-3.5 w-3.5 text-nile" />
                    <span>{t('trips.sedan')}</span>
                  </span>
                  <div className="text-right">
                    <span className="font-black text-ink">${trip.pricing.vehicles.sedan.oneWay}</span>
                    {trip.pricing.vehicles.sedan.roundTrip && (
                      <span className="text-[10px] text-muted ml-1.5 rtl:ml-0 rtl:mr-1.5">
                        ({t('trips.roundTripLabel')}: ${trip.pricing.vehicles.sedan.roundTrip})
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Luxury Car */}
              {trip.pricing?.vehicles.luxury && (
                <div className="flex items-center justify-between pt-1 border-t border-ink/5">
                  <span className="font-semibold text-ink flex items-center gap-1.5 flex-wrap">
                    <Car className="h-3.5 w-3.5 text-nile" />
                    <span>{t('trips.luxury')}</span>
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-nile/10 text-nile px-1.5 py-0.5 text-[9px] font-bold">
                      <Wifi className="h-2.5 w-2.5" />
                      <span>{t('fleet.freeWifi')}</span>
                    </span>
                  </span>
                  <div className="text-right">
                    <span className="font-black text-ink">${trip.pricing.vehicles.luxury.oneWay}</span>
                    {trip.pricing.vehicles.luxury.roundTrip && (
                      <span className="text-[10px] text-muted ml-1.5 rtl:ml-0 rtl:mr-1.5">
                        ({t('trips.roundTripLabel')}: ${trip.pricing.vehicles.luxury.roundTrip})
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* HiAce Van */}
              {trip.pricing?.vehicles.hiace && (
                <div className="flex items-center justify-between pt-1 border-t border-ink/5">
                  <span className="font-semibold text-ink flex items-center gap-1.5">
                    <Car className="h-3.5 w-3.5 text-nile" />
                    <span>{t('trips.hiace')}</span>
                  </span>
                  <div className="text-right">
                    <span className="font-black text-ink">${trip.pricing.vehicles.hiace.oneWay}</span>
                    {trip.pricing.vehicles.hiace.roundTrip && (
                      <span className="text-[10px] text-muted ml-1.5 rtl:ml-0 rtl:mr-1.5">
                        ({t('trips.roundTripLabel')}: ${trip.pricing.vehicles.hiace.roundTrip})
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="mt-4 rounded-xl bg-sand/40 p-3 text-center text-xs text-muted">
              {lang === 'ar' ? 'الأسعار تُحدد حسب الطلب' : 'Custom quotation upon request'}
            </div>
          )}

          {/* Bottom Action & Pricing bar */}
          <div className="mt-auto flex flex-wrap items-end gap-2 gap-y-3 border-t border-ink/10 pt-4 sm:flex-nowrap sm:justify-between">
            <div className="min-w-0 flex-1">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-muted whitespace-nowrap">
                {trip.isPerPerson ? (lang === 'ar' ? 'سعر الفرد' : 'Per Person') : t('trips.fromRate')}
              </span>
              <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5" dir="ltr">
                {trip.isBookable && trip.fromPrice != null ? (
                  <>
                    {anchorPrice != null && (
                      <del className="text-xs font-semibold text-muted">${anchorPrice}</del>
                    )}
                    <span className={`text-xl font-black ${isVipOverDay ? 'text-amber-900' : 'text-ink'}`}>
                      ${trip.fromPrice}
                    </span>
                    <span className="text-[11px] font-bold text-muted">
                      USD {trip.isPerPerson ? (lang === 'ar' ? '/ فرد' : '/ person') : ''}
                    </span>
                  </>
                ) : (
                  <span className="text-xs font-bold text-muted">
                    {lang === 'ar' ? 'عند الطلب' : 'On Request'}
                  </span>
                )}
              </div>
            </div>

            <div className="flex w-full flex-wrap items-center justify-end gap-1.5 sm:w-auto sm:flex-nowrap sm:gap-2">
              <Link
                to={`/${lang}/trips/${trip.slug}`}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-sand/80 px-2.5 sm:px-3 text-xs font-bold text-ink hover:bg-sand transition-all border border-ink/10 whitespace-nowrap shrink-0"
                aria-label={`${t('trips.details')}: ${trip.title}`}
              >
                {t('trips.details')}
              </Link>
              {trip.isBookable ? (
                <Link
                  to={`/${lang}/book?trip=${trip.slug}`}
                  className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 sm:px-4 text-xs font-bold text-white transition-all shadow-md whitespace-nowrap shrink-0 ${
                    isVipOverDay
                      ? 'bg-gradient-to-r from-amber-600 via-amber-500 to-amber-700 hover:from-ink hover:to-ink shadow-amber-600/25'
                      : 'bg-nile hover:bg-ink'
                  }`}
                  aria-label={`${isBalloon ? (lang === 'ar' ? 'احجز الآن' : 'Book Now') : t('trips.bookBtn')}: ${trip.title}`}
                >
                  <span className="whitespace-nowrap">{isBalloon ? (lang === 'ar' ? 'احجز الآن' : 'Book Now') : t('trips.bookBtn')}</span>
                  <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180 shrink-0" />
                </Link>
              ) : (
                <a
                  href={`https://wa.me/${driverPhone}?text=${encodeURIComponent(
                    `Hello Submarina Trips! I would like to inquire about a private trip: ${trip.title}.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 sm:px-4 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-all shadow-md whitespace-nowrap shrink-0"
                >
                  <MessageCircle className="h-3.5 w-3.5 fill-white shrink-0" />
                  <span className="whitespace-nowrap">{lang === 'ar' ? 'تواصل معنا للسعر' : 'Contact us for a price'}</span>
                </a>
              )}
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
          <p className="mt-3 text-sm sm:text-base text-muted leading-relaxed">
            {t('trips.sub')}
          </p>
        </div>

        {dbError ? (
          <div className="py-12 text-center">
            <div className="max-w-md mx-auto rounded-3xl bg-white p-8 border border-ink/10 shadow-md">
              <AlertCircle className="mx-auto h-12 w-12 text-amber-500 mb-3" />
              <h3 className="text-lg font-bold text-ink mb-2">
                {lang === 'ar'
                  ? 'الأسعار غير متوفرة حالياً، يرجى التواصل معنا عبر واتساب'
                  : 'Prices are temporarily unavailable, please contact us on WhatsApp'}
              </h3>
              <p className="text-xs text-muted mb-6">
                {lang === 'ar'
                  ? 'يتم تحديث أسعار الخادم حالياً. يرجى التواصل مع كابتن مصطفى مباشرة لتأكيد الأسعار والحجز الفوري.'
                  : 'Our server rates are momentarily updating. Please contact Captain Mostafa directly for current rates and instant booking.'}
              </p>
              <a
                href={`https://wa.me/${driverPhone}?text=${encodeURIComponent(
                  lang === 'ar'
                    ? 'مرحباً كابتن مصطفى! أود الاستفسار عن أسعار وتفاصيل الرحلات.'
                    : 'Hello Submarina Trips! I would like to inquire about route prices.'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-6 py-3 text-sm shadow-md transition-all"
              >
                <MessageCircle className="h-4 w-4 fill-white" />
                <span>{lang === 'ar' ? 'تواصل عبر واتساب' : 'Chat on WhatsApp'}</span>
              </a>
            </div>
          </div>
        ) : dbTrips === null ? (
          <div className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar gap-4 pb-4 -mx-4 px-4 md:mx-0 md:px-0 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-6 md:pb-0">
            {[1, 2, 3].map((i) => (
              <div key={i} className="w-[84vw] max-w-[340px] shrink-0 snap-start md:w-auto md:max-w-none h-96 rounded-3xl bg-sand/30 animate-pulse border border-ink/10" />
            ))}
          </div>
        ) : (
          <>
            {/* GROUP 1: Intercity Transfers */}
            {intercityTrips.length > 0 && (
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
                <div className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar gap-4 pb-4 -mx-4 px-4 md:mx-0 md:px-0 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-6 md:pb-0">
                  {intercityTrips.map(renderTripCard)}
                </div>
              </div>
            )}

            {/* GROUP 2: Airport Transfers */}
            {airportTrips.length > 0 && (
              <div id="airport-transfers" className="space-y-6 scroll-mt-24">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-ink/10">
                  <div>
                    <h3 className="text-2xl sm:text-3xl font-black text-ink tracking-tight">
                      {t('trips.tabAirports')}
                    </h3>
                    <p className="mt-1 text-xs sm:text-sm text-muted">
                      {lang === 'ar'
                        ? 'استقبال VIP بلا انتظار عند بوابة الوصول مع المساعدة في الحقائب حتى الفندق أو الكروز.'
                        : 'Prompt flight tracking, terminal meet & greet, and direct hotel or cruise arrival transfer.'}
                    </p>
                  </div>
                  <span className="text-xs font-bold text-nile bg-nile/10 px-3.5 py-1.5 rounded-full self-start sm:self-auto shrink-0">
                    {airportTrips.length} {lang === 'ar' ? 'مطارات' : 'Airports'}
                  </span>
                </div>
                <div className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar gap-4 pb-4 -mx-4 px-4 md:mx-0 md:px-0 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-6 md:pb-0">
                  {airportTrips.map(renderTripCard)}
                </div>
              </div>
            )}

            {/* GROUP 3: Day Excursions */}
            {excursionTrips.length > 0 && (
              <div id="day-excursions" className="space-y-6 scroll-mt-24">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-amber-300/40">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h3 className="text-2xl sm:text-3xl font-black text-amber-950 tracking-tight">
                        {t('trips.tabExcursions')}
                      </h3>
                      <span className="inline-flex items-center rounded-full bg-gradient-to-r from-amber-600 to-amber-500 text-white px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider shadow-xs">
                        VIP
                      </span>
                    </div>
                    <p className="mt-1 text-xs sm:text-sm text-amber-900/80">
                      {lang === 'ar'
                        ? 'جولات يوم كامل خاصة لاستكشاف معالم مصر الأثرية والطبيعية بأعلى درجات الراحة والخصوصية.'
                        : "Curated full-day private itineraries covering Egypt's most famous monuments and experiences."}
                    </p>
                  </div>
                  <span className="text-xs font-black text-amber-900 bg-amber-400/25 px-3.5 py-1.5 rounded-full self-start sm:self-auto border border-amber-400/40 shadow-xs shrink-0">
                    {excursionTrips.length} {lang === 'ar' ? 'رحلات فاخرة' : 'VIP Tours'}
                  </span>
                </div>
                <div className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar gap-4 pb-4 -mx-4 px-4 md:mx-0 md:px-0 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-6 md:pb-0">
                  {excursionTrips.map(renderTripCard)}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  )
}
