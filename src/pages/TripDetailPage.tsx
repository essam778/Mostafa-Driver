import { useState, useMemo, useEffect } from 'react'
import { useParams, Link, Navigate } from 'react-router-dom'
import type { TripCard } from '../data/trips'
import { getLocalizedTrip } from '../data/tripTranslations'
import { getTripSeoContent } from '../data/tripSeoData'
import { useI18n } from '../context/I18nContext'
import { APP_CONFIG } from '../lib/config'
import { supabase, Destination, resolveDriverPhone } from '../lib/supabase'
import { buildTripCard, filterActiveDestinations } from '../lib/destinations'
import { getAnchorPriceUsd, getDiscountBadgeLabel } from '../lib/tripPricing'
import SeoHead from '../components/SeoHead'
import Footer from '../components/Footer'
import {
  Compass,
  Clock,
  Navigation,
  Award,
  ShieldCheck,
  CheckCircle2,
  Car,
  PhoneCall,
  ArrowRight,
  ChevronDown,
  HelpCircle,
  AlertTriangle,
  AlertCircle,
  MessageCircle,
  Wifi,
} from 'lucide-react'

function PromoPrice({
  activePrice,
  discountPercent,
  priceClassName,
}: {
  activePrice: number
  discountPercent?: number | null
  priceClassName: string
}) {
  const anchorPrice = getAnchorPriceUsd(activePrice, discountPercent)

  return (
    <span className="inline-flex max-w-full flex-wrap items-baseline justify-end gap-x-2 text-right" dir="ltr">
      {anchorPrice != null && (
        <del className="text-xs font-semibold text-muted">${anchorPrice}</del>
      )}
      <span className={priceClassName}>${activePrice} USD</span>
    </span>
  )
}

export default function TripDetailPage() {
  const { slug: rawSlug } = useParams<{ slug: string }>()
  const { lang, t, isRtl } = useI18n()
  const slug = rawSlug ? rawSlug.replace(/[\])}\s]+$/, '') : ''
  const [openFaq, setOpenFaq] = useState<number | null>(0)
  const [dbDestination, setDbDestination] = useState<Destination | null>(null)
  const [allDbTrips, setAllDbTrips] = useState<Destination[]>([])
  const [approvedReviews, setApprovedReviews] = useState<Array<{
    guest_name: string
    rating: number
    review_text: string
    created_at: string
  }>>([])
  const [loading, setLoading] = useState(true)
  const [dbError, setDbError] = useState(false)
  const driverPhone = resolveDriverPhone()

  // Fetch destination from Supabase to guarantee prices and offer details are 100% database-driven
  useEffect(() => {
    if (!slug) return
    let active = true
    setLoading(true)
    setDbError(false)

    async function load() {
      try {
        const [destRes, reviewsRes] = await Promise.all([
          supabase
            .from('destinations')
            .select('*')
            .eq('is_active', true)
            .order('sort_order', { ascending: true }),
          supabase
            .from('reviews')
            .select('guest_name, rating, review_text, created_at')
            .eq('is_approved', true)
            .order('created_at', { ascending: false })
            .limit(10),
        ])

        if (!active) return

        if (reviewsRes.data) {
          setApprovedReviews(reviewsRes.data)
        }

        if (destRes.error || !destRes.data) {
          console.warn('[TripDetailPage] DB load error:', destRes.error)
          setDbError(true)
          setLoading(false)
          return
        }

        const filtered = filterActiveDestinations(destRes.data as Destination[])
        setAllDbTrips(filtered)

        const match = filtered.find((d) => d.slug === slug)
        if (match) {
          setDbDestination(match)
        } else {
          setDbDestination(null)
        }
        setLoading(false)
      } catch (err) {
        if (!active) return
        console.error('[TripDetailPage] Fetch exception:', err)
        setDbError(true)
        setLoading(false)
      }
    }

    load()

    return () => {
      active = false
    }
  }, [slug])

  // Build unified trip card strictly from DB destination row
  const trip: TripCard | null = useMemo(() => {
    if (!dbDestination) return null
    return buildTripCard(dbDestination)
  }, [dbDestination])

  const localized = useMemo(() => (trip ? getLocalizedTrip(trip, lang) : null), [trip, lang])
  const seoData = useMemo(() => (trip ? getTripSeoContent(trip.slug, lang) : null), [trip, lang])
  const anchorPrice =
    trip?.fromPrice != null
      ? getAnchorPriceUsd(trip.fromPrice, trip.discountPercent)
      : null
  const discountBadgeLabel = trip
    ? getDiscountBadgeLabel(
        trip.discountPercent,
        trip.discountBadge,
        t('booking.discountBadgeDefault')
      )
    : null

  // Other related routes from active DB trips
  const relatedTrips = useMemo(() => {
    if (!trip) return []
    return allDbTrips
      .filter((d) => d.slug !== trip.slug)
      .slice(0, 3)
      .map(buildTripCard)
  }, [trip, allDbTrips])

  // JSON-LD Structured Data for Google Rich Snippets
  const jsonLd = useMemo(() => {
    if (!trip || !seoData || !localized) return []
    const price = trip.fromPrice || 0

    const totalReviews = approvedReviews.length
    const avgRating = totalReviews > 0
      ? Math.round((approvedReviews.reduce((sum, r) => sum + (Number(r.rating) || 5), 0) / totalReviews) * 10) / 10
      : null

    const aggregateRating = totalReviews >= 1 && avgRating !== null ? {
      '@type': 'AggregateRating',
      ratingValue: avgRating,
      reviewCount: totalReviews,
      bestRating: 5,
      worstRating: 1,
    } : undefined

    const reviewsJsonLd = totalReviews >= 1 ? approvedReviews.slice(0, 5).map((r) => ({
      '@type': 'Review',
      author: {
        '@type': 'Person',
        name: r.guest_name || 'Traveler',
      },
      reviewRating: {
        '@type': 'Rating',
        ratingValue: r.rating || 5,
        bestRating: 5,
        worstRating: 1,
      },
      reviewBody: r.review_text,
      datePublished: r.created_at ? r.created_at.split('T')[0] : '2026-01-01',
    })) : undefined

    const rawImage = trip.imageUrl || 'https://www.submarinatrips.com/og-image.jpg'
    const absoluteImage = rawImage.startsWith('http')
      ? rawImage.replace('https://submarinatrips.com', 'https://www.submarinatrips.com')
      : `https://www.submarinatrips.com${rawImage.startsWith('/') ? rawImage : `/${rawImage}`}`

    return [
      {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: seoData.metaTitle,
        description: seoData.metaDesc,
        image: absoluteImage,
        brand: {
          '@type': 'Brand',
          name: 'Submarina Trips',
        },
        ...(aggregateRating ? { aggregateRating } : {}),
        ...(reviewsJsonLd && reviewsJsonLd.length > 0 ? { review: reviewsJsonLd } : {}),
        offers: {
          '@type': 'Offer',
          url: `https://www.submarinatrips.com/${lang}/trips/${trip.slug}`,
          priceCurrency: 'USD',
          price,
          availability: trip.isBookable ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
          validFrom: '2026-01-01',
          priceValidUntil: '2027-12-31',
          hasMerchantReturnPolicy: {
            '@type': 'MerchantReturnPolicy',
            applicableCountry: 'EG',
            returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
            merchantReturnDays: 1,
            returnMethod: 'https://schema.org/ReturnByMail',
            returnFees: 'https://schema.org/FreeReturn',
          },
          shippingDetails: {
            '@type': 'OfferShippingDetails',
            shippingRate: {
              '@type': 'MonetaryAmount',
              value: 0,
              currency: 'USD',
            },
            shippingDestination: {
              '@type': 'DefinedRegion',
              addressCountry: 'EG',
            },
            deliveryTime: {
              '@type': 'ShippingDeliveryTime',
              handlingTime: {
                '@type': 'QuantitativeValue',
                minValue: 0,
                maxValue: 0,
                unitCode: 'DAY',
              },
              transitTime: {
                '@type': 'QuantitativeValue',
                minValue: 0,
                maxValue: 0,
                unitCode: 'DAY',
              },
            },
          },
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
          url: 'https://www.submarinatrips.com',
          telephone: APP_CONFIG.driverPhoneFormatted,
          sameAs: [
            'https://www.instagram.com/submarine.tours?bqrl=MXR0YW9hejhwcHkxdg==',
            'https://www.tiktok.com/@submarine.tours',
          ],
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
            item: `https://www.submarinatrips.com/${lang}`,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Routes & Excursions',
            item: `https://www.submarinatrips.com/${lang}#trips`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: localized.title,
            item: `https://www.submarinatrips.com/${lang}/trips/${trip.slug}`,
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
  }, [trip, localized, seoData, lang, approvedReviews])

  // Redirect if route had stray trailing brackets or punctuation (e.g. luxor-aswan])
  if (rawSlug && slug && rawSlug !== slug) {
    return <Navigate to={`/${lang}/trips/${slug}`} replace />
  }

  if (loading) {
    const initialSeo = slug ? getTripSeoContent(slug, lang) : null
    return (
      <div className="min-h-screen bg-paper text-ink flex items-center justify-center p-8">
        {initialSeo && slug && (
          <SeoHead
            title={initialSeo.metaTitle}
            description={initialSeo.metaDesc}
            lang={lang}
            path={`trips/${slug}`}
          />
        )}
        <div className="text-center">
          <div className="h-8 w-44 bg-sand rounded mx-auto mb-4 animate-pulse" />
          <div className="h-6 w-64 bg-sand rounded mx-auto animate-pulse" />
        </div>
      </div>
    )
  }

  if (dbError) {
    return (
      <div className="min-h-screen bg-paper text-ink flex items-center justify-center p-8">
        <div className="max-w-md mx-auto text-center rounded-3xl bg-white p-8 sm:p-10 border border-ink/10 shadow-lg">
          <AlertCircle className="mx-auto h-12 w-12 text-amber-500 mb-3" />
          <h2 className="text-xl font-bold text-ink mb-2">
            {lang === 'ar'
              ? 'الأسعار غير متوفرة حالياً، يرجى التواصل معنا عبر واتساب'
              : 'Prices are temporarily unavailable, please contact us on WhatsApp'}
          </h2>
          <p className="text-xs text-muted mb-6">
            {lang === 'ar'
              ? 'يتم تحديث أسعار هذه الرحلة حالياً. يرجى مراسلتنا مباشرة عبر واتساب للحصول على السعر الفوري.'
              : 'We are currently updating real-time rates for this route. Please message us on WhatsApp for an immediate quotation.'}
          </p>
          <a
            href={`https://wa.me/${driverPhone}?text=${encodeURIComponent(
              lang === 'ar'
                ? `مرحباً كابتن مصطفى! أود الاستفسار عن تفاصيل وسعر رحلة: ${slug}`
                : `Hello Submarina Trips! I would like to inquire about the ${slug} transfer.`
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
    )
  }

  if (!trip || !localized || !seoData) {
    return (
      <div className="min-h-screen bg-paper text-ink flex items-center justify-center p-8">
        <div className="max-w-md mx-auto text-center rounded-3xl bg-white p-8 border border-ink/10 shadow-sm">
          <AlertTriangle className="mx-auto h-12 w-12 text-amber-500 mb-3" />
          <h2 className="text-xl font-bold text-ink mb-2">{t('tripDetail.notFoundTitle')}</h2>
          <p className="text-xs text-muted mb-6">{t('tripDetail.notFoundDesc')}</p>
          <Link to={`/${lang}#trips`} className="inline-block px-5 py-2.5 rounded-xl bg-nile text-white font-bold text-xs shadow-md">
            {t('tripDetail.viewAll')}
          </Link>
        </div>
      </div>
    )
  }

  const hasSedan = Boolean(trip.pricing?.vehicles.sedan)
  const hasLuxury = Boolean(trip.pricing?.vehicles.luxury)
  const hasHiace = Boolean(trip.pricing?.vehicles.hiace)

  return (
    <div className="min-h-screen bg-paper text-ink overflow-x-hidden">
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
                {discountBadgeLabel && (
                  <span className="inline-flex items-center rounded-full bg-amber-100 px-3 py-1 text-xs font-black text-amber-950 border border-amber-300">
                    {discountBadgeLabel}
                  </span>
                )}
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
                  {trip.isPerPerson ? (
                    <span className="mt-0.5 flex flex-wrap items-baseline gap-x-2 text-sm sm:text-base font-black text-emerald-800" dir="ltr">
                      {anchorPrice != null && (
                        <del className="text-xs font-semibold text-muted">${anchorPrice}</del>
                      )}
                      <span>
                        ${trip.fromPrice} USD {t('trips.perPersonShort')}
                      </span>
                    </span>
                  ) : trip.isBookable && trip.fromPrice != null ? (
                    <span className="mt-0.5 flex flex-wrap items-baseline gap-x-2 text-sm sm:text-base font-black text-emerald-800" dir="ltr">
                      {anchorPrice != null && (
                        <del className="text-xs font-semibold text-muted">${anchorPrice}</del>
                      )}
                      <span>
                        {t('trips.fromRate')} ${trip.fromPrice} USD
                      </span>
                    </span>
                  ) : (
                    <span className="text-sm sm:text-base font-black text-emerald-800 mt-0.5 block">
                      Custom Quoted
                    </span>
                  )}
                </div>
              </div>

              {/* Call-to-Action Buttons */}
              <div className="flex flex-wrap items-center gap-3">
                {trip.isBookable && (
                  <Link
                    to={`/${lang}/book?trip=${trip.slug}`}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-nile px-6 py-4 text-sm font-bold text-white shadow-xl hover:bg-ink transition-all duration-200"
                  >
                    <span>{t('trips.bookBtn')}</span>
                    <ArrowRight className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`} />
                  </Link>
                )}

                <a
                  href={`https://wa.me/${driverPhone}?text=${encodeURIComponent(
                    `Hello Submarina Trips! I would like to inquire about booking the ${localized.title} transfer.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-emerald-600 bg-white px-5 py-4 text-sm font-bold text-emerald-800 hover:bg-emerald-50 transition-all duration-200 shadow-sm"
                >
                  <PhoneCall className="h-4 w-4 text-emerald-600" />
                  <span>{trip.isBookable ? t('trips.whatsAppInquiry') : 'Contact us for a price'}</span>
                </a>
              </div>
            </div>

            {/* Right Column: Hero Photo Card */}
            <div className="lg:col-span-5">
              <div className="relative rounded-3xl overflow-hidden shadow-2xl border border-ink/10 aspect-[4/3] bg-ink">
                <img
                  src={trip.imageUrl}
                  alt={localized.title}
                  className="h-full w-full object-cover"
                  loading="eager"
                  fetchPriority="high"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 text-white">
                  <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    Submarina Trips Executive Fleet
                  </p>
                  <p className="text-xs text-white/80">
                    {t('trips.doorToDoor')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* 4. Vehicle Selection & Transparent USD Pricing Grid (Shows ONLY available vehicles) */}
      <section className="py-12 sm:py-16 px-4 sm:px-6 bg-sand/30 border-b border-ink/10">
        <div className="mx-auto max-w-[1280px]">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <p className="label text-nile">{t('trips.transparentRates')}</p>
            <h2 className="mt-1.5 text-2xl sm:text-4xl font-black text-ink">
              {trip.isPerPerson ? 'Excursion Ticket & Service' : t('trips.chooseVehicleHeading')}
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-muted">
              {trip.isPerPerson
                ? 'Fixed cash USD rate per traveler with all transfers, tickets and service included.'
                : t('trips.transparentRatesSub')}
            </p>
          </div>

          {trip.isPerPerson ? (
            <div className="max-w-xl mx-auto rounded-3xl bg-white p-8 border-2 border-amber-400 shadow-xl text-center">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-amber-100 text-amber-900 mb-4">
                <Award className="h-4 w-4 text-amber-600" />
                <span>Per-Person VIP Experience</span>
              </div>
              <h3 className="text-2xl font-black text-ink mb-2">{localized.title}</h3>
              <p className="text-xs text-muted mb-6">{localized.description}</p>
              <div className="py-4 border-y border-ink/10 mb-6">
                {trip.fromPrice != null && (
                  <PromoPrice
                    activePrice={trip.fromPrice}
                    discountPercent={trip.discountPercent}
                    priceClassName="text-3xl sm:text-5xl font-black text-amber-950"
                  />
                )}
                <span className="text-xs font-bold text-muted block mt-1">per traveler (all inclusive)</span>
              </div>
              <Link
                to={`/${lang}/book?trip=${trip.slug}`}
                className="w-full py-4 rounded-2xl bg-nile hover:bg-ink text-white font-bold text-sm shadow-xl transition-all block text-center"
              >
                {t('trips.bookBtn')}
              </Link>
            </div>
          ) : trip.isBookable ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Sedan Option */}
              {hasSedan && trip.pricing?.vehicles.sedan && (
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
                        <span>Freezing AC &amp; Bottled Water</span>
                      </li>
                    </ul>
                  </div>
                  <div className="pt-4 border-t border-ink/10">
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs text-muted font-semibold">{t('trips.oneWay')}:</span>
                      <PromoPrice
                        activePrice={trip.pricing.vehicles.sedan.oneWay}
                        discountPercent={trip.discountPercent}
                        priceClassName="text-2xl font-black text-ink"
                      />
                    </div>
                    {trip.pricing.vehicles.sedan.roundTrip && (
                      <div className="flex items-baseline justify-between mt-1 text-xs text-muted">
                        <span>{t('trips.roundTrip')}:</span>
                        <PromoPrice
                          activePrice={trip.pricing.vehicles.sedan.roundTrip}
                          discountPercent={trip.discountPercent}
                          priceClassName="font-bold text-nile"
                        />
                      </div>
                    )}
                    <Link
                      to={`/${lang}/book?trip=${trip.slug}&car=sedan`}
                      className="mt-4 w-full py-2.5 rounded-xl bg-sand/80 hover:bg-nile hover:text-white text-xs font-bold text-ink transition-colors block text-center shadow-xs"
                    >
                      {t('trips.selectSedan')}
                    </Link>
                  </div>
                </div>
              )}

              {/* Luxury Car Option */}
              {hasLuxury && trip.pricing?.vehicles.luxury && (
                <div className="rounded-3xl bg-white p-6 border-2 border-nile shadow-md relative flex flex-col justify-between">
                  <div className="absolute -top-3 right-6 bg-nile text-white text-[10px] font-black uppercase tracking-wider px-3 py-0.5 rounded-full shadow-sm">
                    VIP Executive
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="h-10 w-10 rounded-2xl bg-nile/10 flex items-center justify-center text-nile">
                        <Car className="h-5 w-5" />
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap justify-end">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-nile/10 text-nile border border-nile/20">
                          <Wifi className="h-3 w-3" />
                          <span>{t('fleet.freeWifi')}</span>
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-100 text-amber-900">
                          Premium Class
                        </span>
                      </div>
                    </div>
                    <h3 className="text-lg font-bold text-ink mb-1">{t('trips.luxury')}</h3>
                    <p className="text-xs text-muted mb-4">{t('booking.vehLuxurySub')}</p>
                    <ul className="space-y-2 text-xs text-ink/80 mb-6">
                      <li className="flex items-center gap-2">
                        <Wifi className="h-3.5 w-3.5 text-nile shrink-0" />
                        <span className="font-bold text-nile">{t('fleet.freeWifi')}</span>
                      </li>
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
                        <span>Chilled Drinks &amp; USB Chargers</span>
                      </li>
                    </ul>
                  </div>
                  <div className="pt-4 border-t border-ink/10">
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs text-muted font-semibold">{t('trips.oneWay')}:</span>
                      <PromoPrice
                        activePrice={trip.pricing.vehicles.luxury.oneWay}
                        discountPercent={trip.discountPercent}
                        priceClassName="text-2xl font-black text-nile"
                      />
                    </div>
                    {trip.pricing.vehicles.luxury.roundTrip && (
                      <div className="flex items-baseline justify-between mt-1 text-xs text-muted">
                        <span>{t('trips.roundTrip')}:</span>
                        <PromoPrice
                          activePrice={trip.pricing.vehicles.luxury.roundTrip}
                          discountPercent={trip.discountPercent}
                          priceClassName="font-bold text-nile"
                        />
                      </div>
                    )}
                    <Link
                      to={`/${lang}/book?trip=${trip.slug}&car=luxury`}
                      className="mt-4 w-full py-2.5 rounded-xl bg-nile text-white hover:bg-ink text-xs font-bold transition-colors shadow-md block text-center"
                    >
                      {t('trips.selectLuxury')}
                    </Link>
                  </div>
                </div>
              )}

              {/* HiAce Van Option */}
              {hasHiace && trip.pricing?.vehicles.hiace && (
                <div className="rounded-3xl bg-white p-6 border border-ink/10 shadow-sm flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="h-10 w-10 rounded-2xl bg-sand/80 flex items-center justify-center text-nile">
                        <Car className="h-5 w-5" />
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-nile/10 text-nile">
                        Group &amp; Family
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-ink mb-1">{t('trips.hiace')}</h3>
                    <p className="text-xs text-muted mb-4">{t('booking.vehHiAceSub')}</p>
                    <ul className="space-y-2 text-xs text-ink/80 mb-6">
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                        <span>{t('booking.hiAceCapacity')}</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                        <span>10+ Large Suitcases</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                        <span>High Ceiling &amp; Powerful AC</span>
                      </li>
                    </ul>
                  </div>
                  <div className="pt-4 border-t border-ink/10">
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs text-muted font-semibold">{t('trips.oneWay')}:</span>
                      <PromoPrice
                        activePrice={trip.pricing.vehicles.hiace.oneWay}
                        discountPercent={trip.discountPercent}
                        priceClassName="text-2xl font-black text-ink"
                      />
                    </div>
                    {trip.pricing.vehicles.hiace.roundTrip && (
                      <div className="flex items-baseline justify-between mt-1 text-xs text-muted">
                        <span>{t('trips.roundTrip')}:</span>
                        <PromoPrice
                          activePrice={trip.pricing.vehicles.hiace.roundTrip}
                          discountPercent={trip.discountPercent}
                          priceClassName="font-bold text-nile"
                        />
                      </div>
                    )}
                    <Link
                      to={`/${lang}/book?trip=${trip.slug}&car=hiace`}
                      className="mt-4 w-full py-2.5 rounded-xl bg-sand/80 hover:bg-nile hover:text-white text-xs font-bold text-ink transition-colors block text-center shadow-xs"
                    >
                      {t('trips.selectHiAce')}
                    </Link>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="max-w-md mx-auto text-center rounded-3xl bg-white p-8 border border-ink/10 shadow-sm">
              <p className="text-base font-bold text-ink mb-2">{t('tripDetail.customQuotedTitle')}</p>
              <p className="text-xs text-muted mb-6">
                {t('tripDetail.customQuotedDesc')}
              </p>
              <a
                href={`https://wa.me/${driverPhone}?text=${encodeURIComponent(
                  `Hello Submarina Trips! I would like to inquire about booking the ${localized.title} transfer.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-6 py-3 text-sm shadow-md transition-all"
              >
                <PhoneCall className="h-4 w-4" />
                <span>{t('tripDetail.contactUsPrice')}</span>
              </a>
            </div>
          )}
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
                    <div className="mb-1 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                      <h4 className="min-w-0 break-words font-bold text-sm text-ink">{step.title}</h4>
                      <span className="shrink-0 text-[11px] font-mono text-muted">{step.time}</span>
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

      {/* 7. Frequently Asked Questions (FAQ) with Accordion */}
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
                <div
                  key={idx}
                  className="rounded-2xl bg-white border border-ink/10 overflow-hidden shadow-xs"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full p-4 sm:p-5 text-left flex items-center justify-between gap-4 font-bold text-sm sm:text-base text-ink hover:bg-sand/20 transition-colors"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-nile transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-4 sm:px-5 pb-5 text-xs sm:text-sm text-muted leading-relaxed border-t border-ink/5 pt-3">
                      {faq.a}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* 8. Bottom Booking Call-to-Action Bar */}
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
            {trip.isBookable ? (
              <Link
                to={`/${lang}/book?trip=${trip.slug}`}
                className="inline-flex items-center justify-center gap-2.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 px-8 py-4 text-sm sm:text-base font-black shadow-2xl transition-all duration-200 hover:scale-[1.02]"
              >
                <span>{t('trips.bookBtn')}</span>
                <ArrowRight className={`h-5 w-5 ${isRtl ? 'rotate-180' : ''}`} />
              </Link>
            ) : null}
            <a
              href={`https://wa.me/${driverPhone}?text=${encodeURIComponent(
                `Hello Submarina Trips! I would like to reserve the ${localized.title} transfer.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/25 bg-white/10 backdrop-blur-xs px-6 py-4 text-sm sm:text-base font-bold text-white hover:bg-white/20 transition-all duration-200"
            >
              <PhoneCall className="h-4 w-4 text-emerald-400" />
              <span>{trip.isBookable ? t('trips.whatsAppInquiry') : 'Contact us for a price'}</span>
            </a>
          </div>
        </div>
      </section>

      {/* 9. Related Destinations Cross-Navigation */}
      <section className="py-12 sm:py-16 px-4 sm:px-6 bg-sand/20">
        <div className="mx-auto max-w-[1280px]">
          <div className="flex items-center justify-between mb-8">
            <div>
              <p className="label text-nile">{t('trips.label')}</p>
              <h2 className="text-xl sm:text-3xl font-black text-ink">
                {t('trips.exploreMore')}
              </h2>
            </div>
            <Link
              to={`/${lang}#trips`}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-nile hover:text-ink transition-colors"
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
                      {rel.isPerPerson
                        ? `$${rel.fromPrice} USD ${t('trips.perPersonShort')}`
                        : `${t('trips.fromRate')} $${rel.fromPrice} USD`}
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
