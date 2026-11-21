import { useState, useMemo, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  Clock,
  MapPin,
  ShieldCheck,
  CheckCircle2,
  Car,
  PhoneCall,
  ArrowRight,
  ChevronDown,
  Navigation,
  Compass,
  Award,
} from 'lucide-react'
import { STATIC_TRIPS, TripCard } from '../data/trips'
import { getLocalizedTrip } from '../data/tripTranslations'
import { getTripSeoContent } from '../data/tripSeoData'
import { useI18n } from '../context/I18nContext'
import { supabase } from '../lib/supabase'
import SeoHead from '../components/SeoHead'
import Footer from '../components/Footer'

export default function TripDetailPage() {
  const { slug } = useParams<{ slug: string }>()
  const { lang, t, isRtl } = useI18n()
  const [openFaq, setOpenFaq] = useState<number | null>(0)
  const [dbDestination, setDbDestination] = useState<any | null>(null)

  // Fetch dynamic destination from Supabase to support custom admin routes and custom images
  useEffect(() => {
    if (!slug) return
    supabase
      .from('destinations')
      .select('*')
      .eq('slug', slug)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setDbDestination(data)
      })
  }, [slug])

  // Find the trip by slug or id, merging dynamic DB data if available
  const trip: TripCard = useMemo(() => {
    const staticFound = STATIC_TRIPS.find((tr) => tr.slug === slug || tr.id === slug)

    if (dbDestination) {
      const sPrice = Number(
        dbDestination.price_usd || dbDestination.est_price_egp || (staticFound ? staticFound.sedanPrice.oneWay : 50)
      )
      const luxPrice = Number(
        dbDestination.luxury_price_usd ||
          (staticFound?.luxuryPrice ? staticFound.luxuryPrice.oneWay : Math.round(sPrice * 1.25))
      )
      const hiacePrice = Number(
        dbDestination.hiace_price_usd ||
          (staticFound?.hiacePrice ? staticFound.hiacePrice.oneWay : Math.round(sPrice * 1.25))
      )
      const rtPrice = dbDestination.roundtrip_price_usd
        ? Number(dbDestination.roundtrip_price_usd)
        : Math.round(sPrice * 1.85)

      const category = (dbDestination.category || staticFound?.category || 'intercity') as any
      const isAirport = category === 'airport'
      const isExcursion = category === 'excursion'

      const pickup =
        dbDestination.pickup_default ||
        staticFound?.pickup ||
        dbDestination.name?.split('↔')[0]?.trim() ||
        dbDestination.name ||
        ''
      const dropoff =
        dbDestination.dropoff_default || staticFound?.dropoff || dbDestination.name?.split('↔')[1]?.trim() || ''

      return {
        id: dbDestination.slug || staticFound?.id || slug || 'custom-trip',
        slug: dbDestination.slug || staticFound?.slug || slug || 'custom-trip',
        title: dbDestination.name || staticFound?.title || 'Private Egypt Transfer',
        description: dbDestination.description || staticFound?.description || '',
        category,
        // ALWAYS prioritize the image uploaded by the admin
        imageUrl: dbDestination.image_url || staticFound?.imageUrl || '/images/hero-1.webp',
        badge:
          dbDestination.badge ||
          staticFound?.badge ||
          (isAirport ? 'Airport Transfer' : isExcursion ? 'VIP Excursion' : 'Popular Route'),
        duration: dbDestination.duration || staticFound?.duration || '3 - 4 hrs',
        distance: dbDestination.distance || staticFound?.distance || '235 km',
        allowRoundTrip: isAirport ? false : isExcursion ? false : dbDestination.allow_roundtrip !== false,
        pickup,
        dropoff,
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
        highlights: staticFound?.highlights || [
          'Complimentary "Meet & Greet"',
          'Freezing air conditioning & chilled bottled water',
          'Licensed executive chauffeur',
          'Door-to-door private hotel transfer',
        ],
        translations: dbDestination.translations || staticFound?.translations,
      }
    }

    return staticFound || STATIC_TRIPS[0]
  }, [slug, dbDestination])

  const localized = useMemo(() => getLocalizedTrip(trip, lang), [trip, lang])
  const seoData = useMemo(() => getTripSeoContent(trip.slug, lang), [trip.slug, lang])

  // Other related routes (excluding the current one)
  const relatedTrips = useMemo(() => {
    return STATIC_TRIPS.filter((tr) => tr.id !== trip.id && tr.slug !== trip.slug).slice(0, 3)
  }, [trip.id, trip.slug])

  // JSON-LD Structured Data for Google Rich Snippets
  const jsonLd = useMemo(() => {
    const minPrice = trip.isPerPerson ? trip.perPersonRate || 70 : trip.sedanPrice.oneWay

    return [
      {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: seoData.metaTitle,
        description: seoData.metaDesc,
        image: trip.imageUrl,
        brand: {
          '@type': 'Brand',
          name: 'Submarina Trips',
        },
        offers: {
          '@type': 'Offer',
          url: `https://submarinatrips.com/${lang}/trips/${trip.slug}`,
          priceCurrency: 'USD',
          price: minPrice,
          availability: 'https://schema.org/InStock',
          validFrom: '2026-01-01',
          priceValidUntil: '2027-12-31',
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'TouristTrip',
        name: localized.title,
        description: localized.description,
        touristType: ['International Travelers', 'Couples', 'Families'],
        itinerary: {
          '@type': 'ItemList',
          itemListElement: seoData.itinerary.map((step, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            name: step.title,
            description: step.desc,
          })),
        },
        provider: {
          '@type': 'TravelAgency',
          name: 'Submarina Trips',
          url: 'https://submarinatrips.com',
          telephone: '+201098459135',
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: `https://submarinatrips.com/${lang}`,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Routes & Excursions',
            item: `https://submarinatrips.com/${lang}#trips`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: localized.title,
            item: `https://submarinatrips.com/${lang}/trips/${trip.slug}`,
          },
        ],
      },
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: seoData.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.q,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.a,
          },
        })),
      },
    ]
  }, [trip, localized, seoData, lang])

  const isExcursion = trip.category === 'excursion'

  return (
    <div className="min-h-screen bg-paper text-ink">
      {/* 1. Dynamic SEO Head with canonical, hreflang for all 7 languages & JSON-LD */}
      <SeoHead
        title={seoData.metaTitle}
        description={seoData.metaDesc}
        lang={lang}
        path={`trips/${trip.slug}`}
        imageUrl={trip.imageUrl}
        jsonLd={jsonLd}
      />

      {/* 2. Breadcrumbs Bar */}
      <nav aria-label="Breadcrumb" className="pt-24 pb-4 px-4 sm:px-6 bg-sand/30 border-b border-ink/10">
        <div className="mx-auto max-w-[1280px] flex items-center gap-2 text-xs text-muted flex-wrap">
          <Link to={`/${lang}`} className="hover:text-nile transition-colors">
            {t('nav.brand')}
          </Link>
          <span>/</span>
          <Link to={`/${lang}#trips`} className="hover:text-nile transition-colors">
            {t('trips.tabAll')}
          </Link>
          <span>/</span>
          <span className="font-bold text-ink truncate max-w-[260px] sm:max-w-none">
            {localized.title}
          </span>
        </div>
      </nav>

      {/* 3. Hero Header Section */}
      <header className="relative py-10 sm:py-16 px-4 sm:px-6 bg-gradient-to-b from-sand/30 via-paper to-paper border-b border-ink/10">
        <div className="mx-auto max-w-[1280px]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left Column: Key Info & Search Headline */}
            <div className="lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2 mb-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-nile text-white shadow-sm">
                  <Compass className="h-3.5 w-3.5 text-amber-300" />
                  {localized.badge || 'VIP Private Transfer'}
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-200">
                  <ShieldCheck className="h-3.5 w-3.5 text-amber-700" />
                  {t('trips.meetAndGreetBadge')}
                </span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-ink tracking-tight leading-[1.1] mb-4">
                {seoData.h1Title || localized.title}
              </h1>

              <p className="text-sm sm:text-lg text-muted leading-relaxed mb-6">
                {seoData.tagline || localized.description}
              </p>

              {/* Fast Facts Pill Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-sand/60 border border-ink/10 mb-8">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted flex items-center gap-1">
                    <Clock className="h-3 w-3 text-nile" />
                    {t('trips.duration')}
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-ink mt-0.5 block truncate">
                    {localized.duration}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted flex items-center gap-1">
                    <Navigation className="h-3 w-3 text-nile" />
                    {t('trips.distance')}
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-ink mt-0.5 block truncate">
                    {localized.distance}
                  </span>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted flex items-center gap-1">
                    <Award className="h-3 w-3 text-nile" />
                    {t('trips.fixedCashRate')}
                  </span>
                  <span className="text-sm sm:text-base font-black text-emerald-800 mt-0.5 block">
                    {trip.isPerPerson
                      ? `$${trip.perPersonRate} USD ${t('trips.perPersonShort')}`
                      : `${t('trips.fromRate')} $${trip.sedanPrice.oneWay} USD`}
                  </span>
                </div>
              </div>

              {/* Call-to-Action Buttons */}
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to={`/${lang}/book?trip=${trip.slug}`}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-nile px-6 py-4 text-sm font-bold text-white shadow-xl hover:bg-ink transition-all duration-200"
                >
                  <span>{t('trips.bookBtn')}</span>
                  <ArrowRight className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`} />
                </Link>

                <a
                  href={`https://wa.me/201098459135?text=${encodeURIComponent(
                    `Hello Submarina Trips! I would like to inquire about booking the ${localized.title} transfer.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-emerald-600 bg-white px-5 py-4 text-sm font-bold text-emerald-800 hover:bg-emerald-50 transition-all duration-200 shadow-sm"
                >
                  <PhoneCall className="h-4 w-4 text-emerald-600" />
                  <span>{t('trips.whatsAppInquiry')}</span>
                </a>
              </div>
            </div>

            {/* Right Column: Hero High-Res Photo & Visual Card */}
            <div className="lg:col-span-5">
              <div className="relative overflow-hidden rounded-3xl border border-ink/10 shadow-2xl bg-ink aspect-[4/3] group">
                <img
                  src={trip.imageUrl}
                  alt={localized.title}
                  loading="eager"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 text-white">
                  <div className="flex items-center gap-2 text-xs font-semibold text-sand mb-1">
                    <MapPin className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                    <span>{localized.pickup} ➔ {localized.dropoff}</span>
                  </div>
                  <p className="text-xs text-white/80">
                    {t('trips.doorToDoor')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* 4. Vehicle Selection & Transparent USD Pricing Grid */}
      <section className="py-12 sm:py-16 px-4 sm:px-6 bg-sand/30 border-b border-ink/10">
        <div className="mx-auto max-w-[1280px]">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <p className="label text-nile">{t('trips.transparentRates')}</p>
            <h2 className="mt-1.5 text-2xl sm:text-4xl font-black text-ink">
              {t('trips.chooseVehicleHeading')}
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-muted">
              {t('trips.transparentRatesSub')}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Sedan Option */}
            <div className="rounded-3xl bg-white p-6 border border-ink/10 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="h-10 w-10 rounded-2xl bg-sand/80 flex items-center justify-center text-nile">
                    <Car className="h-5 w-5" />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-nile/10 text-nile">
                    Standard Sedan
                  </span>
                </div>
                <h3 className="text-lg font-bold text-ink mb-1">{t('trips.sedan')}</h3>
                <p className="text-xs text-muted mb-4">{t('booking.vehSedanSub')}</p>
                <ul className="space-y-2 text-xs text-ink/80 mb-6">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>1 - 3 Passengers</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>2 - 3 Standard Bags</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>Freezing AC & Bottled Water</span>
                  </li>
                </ul>
              </div>
              <div className="pt-4 border-t border-ink/10">
                {isExcursion ? (
                  <div className="flex items-baseline justify-between mb-1">
                    <span className="text-xs text-muted font-semibold">{t('trips.estimated')}:</span>
                    <span className="text-2xl font-black text-ink">${trip.sedanPrice.oneWay} USD</span>
                  </div>
                ) : (
                  <>
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs text-muted font-semibold">{t('trips.oneWay')}:</span>
                      <span className="text-2xl font-black text-ink">${trip.sedanPrice.oneWay} USD</span>
                    </div>
                    {trip.allowRoundTrip && trip.sedanPrice.roundTrip && (
                      <div className="flex items-baseline justify-between mt-1 text-xs text-muted">
                        <span>{t('trips.roundTrip')}:</span>
                        <span className="font-bold text-nile">${trip.sedanPrice.roundTrip} USD</span>
                      </div>
                    )}
                  </>
                )}
                {isExcursion && (
                  <p className="text-[11px] font-semibold text-emerald-700 mt-1 mb-2">
                    {t('trips.excursionIncluded')}
                  </p>
                )}
                <Link
                  to={`/${lang}/book?trip=${trip.slug}&car=sedan`}
                  className="mt-4 w-full py-2.5 rounded-xl bg-sand/80 hover:bg-nile hover:text-white text-xs font-bold text-ink transition-colors block text-center shadow-xs"
                >
                  {t('trips.selectSedan')}
                </Link>
              </div>
            </div>

            {/* Luxury Car Option */}
            <div className="rounded-3xl bg-white p-6 border-2 border-nile shadow-md relative flex flex-col justify-between">
              <div className="absolute -top-3 right-6 bg-nile text-white text-[10px] font-black uppercase tracking-wider px-3 py-0.5 rounded-full shadow-sm">
                VIP Executive
              </div>
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="h-10 w-10 rounded-2xl bg-nile/10 flex items-center justify-center text-nile">
                    <Car className="h-5 w-5" />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-100 text-amber-900">
                    Premium Class
                  </span>
                </div>
                <h3 className="text-lg font-bold text-ink mb-1">{t('trips.luxury')}</h3>
                <p className="text-xs text-muted mb-4">{t('booking.vehLuxurySub')}</p>
                <ul className="space-y-2 text-xs text-ink/80 mb-6">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>1 - 3 Passengers (VIP Comfort)</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>3 - 4 Large Bags</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>Chilled Drinks & USB Chargers</span>
                  </li>
                </ul>
              </div>
              <div className="pt-4 border-t border-ink/10">
                {trip.luxuryPrice ? (
                  <>
                    {isExcursion ? (
                      <div className="flex items-baseline justify-between mb-1">
                        <span className="text-xs text-muted font-semibold">{t('trips.estimated')}:</span>
                        <span className="text-2xl font-black text-nile">${trip.luxuryPrice.oneWay} USD</span>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-baseline justify-between">
                          <span className="text-xs text-muted font-semibold">{t('trips.oneWay')}:</span>
                          <span className="text-2xl font-black text-nile">${trip.luxuryPrice.oneWay} USD</span>
                        </div>
                        {trip.allowRoundTrip && trip.luxuryPrice.roundTrip && (
                          <div className="flex items-baseline justify-between mt-1 text-xs text-muted">
                            <span>{t('trips.roundTrip')}:</span>
                            <span className="font-bold text-nile">${trip.luxuryPrice.roundTrip} USD</span>
                          </div>
                        )}
                      </>
                    )}
                    {isExcursion && (
                      <p className="text-[11px] font-semibold text-emerald-700 mt-1 mb-2">
                        {t('trips.excursionIncluded')}
                      </p>
                    )}
                  </>
                ) : (
                  <p className="text-xs text-muted py-2">Available upon special request</p>
                )}
                <Link
                  to={`/${lang}/book?trip=${trip.slug}&car=luxury`}
                  className="mt-4 w-full py-2.5 rounded-xl bg-nile text-white hover:bg-ink text-xs font-bold transition-colors shadow-md block text-center"
                >
                  {t('trips.selectLuxury')}
                </Link>
              </div>
            </div>

            {/* HiAce Van Option */}
            <div className="rounded-3xl bg-white p-6 border border-ink/10 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="h-10 w-10 rounded-2xl bg-sand/80 flex items-center justify-center text-nile">
                    <Car className="h-5 w-5" />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-nile/10 text-nile">
                    Group & Family
                  </span>
                </div>
                <h3 className="text-lg font-bold text-ink mb-1">{t('trips.hiace')}</h3>
                <p className="text-xs text-muted mb-4">{t('booking.vehHiAceSub')}</p>
                <ul className="space-y-2 text-xs text-ink/80 mb-6">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>Up to 10 Passengers</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>10+ Large Suitcases</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>High Ceiling & Powerful AC</span>
                  </li>
                </ul>
              </div>
              <div className="pt-4 border-t border-ink/10">
                {trip.hiacePrice ? (
                  <>
                    {isExcursion ? (
                      <div className="flex items-baseline justify-between mb-1">
                        <span className="text-xs text-muted font-semibold">{t('trips.estimated')}:</span>
                        <span className="text-2xl font-black text-ink">${trip.hiacePrice.oneWay} USD</span>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-baseline justify-between">
                          <span className="text-xs text-muted font-semibold">{t('trips.oneWay')}:</span>
                          <span className="text-2xl font-black text-ink">${trip.hiacePrice.oneWay} USD</span>
                        </div>
                        {trip.allowRoundTrip && trip.hiacePrice.roundTrip && (
                          <div className="flex items-baseline justify-between mt-1 text-xs text-muted">
                            <span>{t('trips.roundTrip')}:</span>
                            <span className="font-bold text-nile">${trip.hiacePrice.roundTrip} USD</span>
                          </div>
                        )}
                      </>
                    )}
                    {isExcursion && (
                      <p className="text-[11px] font-semibold text-emerald-700 mt-1 mb-2">
                        {t('trips.excursionIncluded')}
                      </p>
                    )}
                  </>
                ) : (
                  <p className="text-xs text-muted py-2">Sedan option available for this route</p>
                )}
                <Link
                  to={`/${lang}/book?trip=${trip.slug}&car=hiace`}
                  className="mt-4 w-full py-2.5 rounded-xl bg-sand/80 hover:bg-nile hover:text-white text-xs font-bold text-ink transition-colors block text-center shadow-xs"
                >
                  {t('trips.selectHiAce')}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Detailed Route Itinerary & Step-by-Step Breakdown */}
      <section className="py-12 sm:py-16 px-4 sm:px-6 bg-paper border-b border-ink/10">
        <div className="mx-auto max-w-[1280px]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-5">
              <p className="label text-nile">{t('trips.itineraryHeading')}</p>
              <h2 className="mt-1.5 text-2xl sm:text-4xl font-black text-ink leading-tight">
                {t('trips.howItWorks')}
              </h2>
              <p className="mt-3 text-xs sm:text-sm text-muted leading-relaxed">
                {t('hero.sub')}
              </p>

              {/* Landmark Chips if applicable */}
              {trip.landmarks && trip.landmarks.length > 0 && (
                <div className="mt-6 p-4 rounded-2xl bg-sand/60 border border-ink/10">
                  <h3 className="text-xs font-bold text-ink mb-2">{t('trips.includedLandmarks')}:</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {trip.landmarks.map((landmark, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-1 rounded-lg bg-white border border-ink/10 text-xs font-semibold text-nile shadow-sm"
                      >
                        🏛️ {landmark}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-7 space-y-4">
              {seoData.itinerary.map((step) => (
                <div key={step.step} className="flex gap-4 p-4 rounded-2xl bg-sand/30 border border-ink/10">
                  <div className="h-10 w-10 rounded-xl bg-nile text-white flex items-center justify-center font-black text-sm shrink-0 shadow">
                    0{step.step}
                  </div>
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <h4 className="font-bold text-sm text-ink">{step.title}</h4>
                      <span className="text-[11px] font-mono text-muted">{step.time}</span>
                    </div>
                    <p className="text-xs text-muted leading-relaxed">{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. Submarina Trips Standards Guarantees */}
      <section className="py-12 sm:py-16 px-4 sm:px-6 bg-sand/30 border-b border-ink/10">
        <div className="mx-auto max-w-[1280px]">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <p className="label text-nile">{t('trips.companyStandards')}</p>
            <h2 className="mt-1.5 text-2xl sm:text-4xl font-black text-ink">
              {t('trips.submarinaGuarantee')}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="rounded-2xl bg-white p-5 border border-ink/10 shadow-sm">
              <ShieldCheck className="h-6 w-6 text-amber-600 mb-3" />
              <h3 className="font-bold text-sm text-ink mb-1">{t('fleet.f1.title')}</h3>
              <p className="text-xs text-muted leading-relaxed">{t('fleet.f1.desc')}</p>
            </div>
            <div className="rounded-2xl bg-white p-5 border border-ink/10 shadow-sm">
              <Car className="h-6 w-6 text-nile mb-3" />
              <h3 className="font-bold text-sm text-ink mb-1">{t('fleet.f2.title')}</h3>
              <p className="text-xs text-muted leading-relaxed">{t('fleet.f2.desc')}</p>
            </div>
            <div className="rounded-2xl bg-white p-5 border border-ink/10 shadow-sm">
              <Award className="h-6 w-6 text-emerald-600 mb-3" />
              <h3 className="font-bold text-sm text-ink mb-1">{t('fleet.f4.title')}</h3>
              <p className="text-xs text-muted leading-relaxed">{t('fleet.f4.desc')}</p>
            </div>
            <div className="rounded-2xl bg-white p-5 border border-ink/10 shadow-sm">
              <Clock className="h-6 w-6 text-nile mb-3" />
              <h3 className="font-bold text-sm text-ink mb-1">{t('fleet.f5.title')}</h3>
              <p className="text-xs text-muted leading-relaxed">{t('fleet.f5.desc')}</p>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Route-Specific FAQs Accordion */}
      <section className="py-12 sm:py-16 px-4 sm:px-6 bg-paper border-b border-ink/10">
        <div className="mx-auto max-w-[800px]">
          <div className="text-center mb-8">
            <p className="label text-nile">{t('faq.label')}</p>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-black text-ink">
              {t('trips.faqHeading')}
            </h2>
          </div>

          <div className="space-y-3">
            {seoData.faqs.map((faq, idx) => {
              const isOpen = openFaq === idx
              return (
                <div key={idx} className="rounded-2xl border border-ink/10 bg-sand/30 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between p-4 text-left font-bold text-xs sm:text-sm text-ink hover:bg-sand/60 transition-colors"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 text-muted transition-transform duration-200 shrink-0 ${
                        isOpen ? 'rotate-180 text-nile' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="p-4 pt-0 text-xs text-muted/90 leading-relaxed border-t border-ink/5 bg-white/60">
                      {faq.a}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* 8. Dedicated Reservation CTA Banner (Replaced embedded booking form as requested) */}
      <section className="py-14 sm:py-20 px-4 sm:px-6 bg-gradient-to-br from-nile to-ink text-white">
        <div className="mx-auto max-w-4xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 backdrop-blur-xs px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-amber-300 mb-3 border border-white/10">
            <ShieldCheck className="h-4 w-4 text-amber-400" />
            <span>{t('trips.meetAndGreetBadge')}</span>
          </span>
          <h2 className="text-2xl sm:text-4xl lg:text-5xl font-black tracking-tight mb-4">
            {t('trips.reserveCta')}
          </h2>
          <p className="text-sm sm:text-base text-white/80 max-w-2xl mx-auto mb-8 leading-relaxed">
            {t('trips.transparentRatesSub')}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link
              to={`/${lang}/book?trip=${trip.slug}`}
              className="inline-flex items-center justify-center gap-2.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 px-8 py-4 text-sm sm:text-base font-black shadow-2xl transition-all duration-200 hover:scale-[1.02]"
            >
              <span>{t('trips.bookBtn')}</span>
              <ArrowRight className={`h-5 w-5 ${isRtl ? 'rotate-180' : ''}`} />
            </Link>
            <a
              href={`https://wa.me/201098459135?text=${encodeURIComponent(
                `Hello Submarina Trips! I would like to reserve the ${localized.title} transfer.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/25 bg-white/10 backdrop-blur-xs px-6 py-4 text-sm sm:text-base font-bold text-white hover:bg-white/20 transition-all duration-200"
            >
              <PhoneCall className="h-4 w-4 text-emerald-400" />
              <span>{t('trips.whatsAppInquiry')}</span>
            </a>
          </div>
        </div>
      </section>

      {/* 9. Related Excursions Grid */}
      <section className="py-12 sm:py-16 px-4 sm:px-6 bg-paper">
        <div className="mx-auto max-w-[1280px]">
          <div className="flex items-center justify-between mb-8">
            <div>
              <p className="label text-nile">{t('trips.label')}</p>
              <h2 className="text-xl sm:text-3xl font-black text-ink">{t('trips.exploreMore')}</h2>
            </div>
            <Link
              to={`/${lang}#trips`}
              className="text-xs font-bold text-nile hover:underline inline-flex items-center gap-1"
            >
              <span>{t('trips.tabAll')}</span>
              <ArrowRight className={`h-3.5 w-3.5 ${isRtl ? 'rotate-180' : ''}`} />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {relatedTrips.map((rel) => {
              const relLoc = getLocalizedTrip(rel, lang)
              return (
                <article
                  key={rel.id}
                  className="rounded-3xl bg-white border border-ink/10 shadow-sm overflow-hidden flex flex-col justify-between group hover:shadow-md transition-shadow"
                >
                  <div className="relative aspect-[16/9] overflow-hidden bg-ink">
                    <img
                      src={rel.imageUrl}
                      alt={relLoc.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute top-3 left-3 bg-white/95 px-2.5 py-1 rounded-full text-[10px] font-black uppercase text-nile shadow">
                      {t('trips.fromRate')} ${rel.sedanPrice.oneWay} USD
                    </div>
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-bold text-base text-ink mb-1 group-hover:text-nile transition-colors">
                        {relLoc.title}
                      </h3>
                      <p className="text-xs text-muted line-clamp-2 mb-4">{relLoc.description}</p>
                    </div>
                    <Link
                      to={`/${lang}/trips/${rel.slug}`}
                      className="w-full py-2.5 rounded-xl bg-sand/70 hover:bg-nile hover:text-white text-xs font-bold text-ink text-center transition-colors block"
                    >
                      {t('trips.viewDetails')}
                    </Link>
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      {/* 10. Footer */}
      <Footer />
    </div>
  )
}
