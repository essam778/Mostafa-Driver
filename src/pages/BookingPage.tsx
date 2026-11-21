import { useState, useMemo, useEffect } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { STATIC_TRIPS, TripCard, VehicleType } from '../data/trips'
import { useI18n } from '../context/I18nContext'
import { supabase } from '../lib/supabase'
import BookingForm from '../components/BookingForm'
import SeoHead from '../components/SeoHead'
import { ShieldCheck, ArrowLeft, Clock, Award, CheckCircle } from 'lucide-react'

export default function BookingPage() {
  const { t, lang, isRtl } = useI18n()
  const [searchParams] = useSearchParams()
  const tripParam = searchParams.get('trip')
  const carParam = (searchParams.get('car') as VehicleType) || 'sedan'
  const [dbTrip, setDbTrip] = useState<any | null>(null)

  useEffect(() => {
    if (!tripParam) return
    const staticFound = STATIC_TRIPS.find((t) => t.slug === tripParam || t.id === tripParam)
    if (!staticFound) {
      supabase
        .from('destinations')
        .select('*')
        .eq('slug', tripParam)
        .maybeSingle()
        .then(({ data }) => {
          if (data) setDbTrip(data)
        })
    }
  }, [tripParam])

  const initialTrip = useMemo<TripCard>(() => {
    if (!tripParam) return STATIC_TRIPS[0]
    const staticFound = STATIC_TRIPS.find((t) => t.slug === tripParam || t.id === tripParam)
    if (staticFound) return staticFound

    if (dbTrip) {
      const sPrice = Number(dbTrip.price_usd || dbTrip.est_price_egp || 50)
      const luxPrice = Number(dbTrip.luxury_price_usd || Math.round(sPrice * 1.25))
      const hiacePrice = Number(dbTrip.hiace_price_usd || Math.round(sPrice * 1.25))
      const rtPrice = dbTrip.roundtrip_price_usd ? Number(dbTrip.roundtrip_price_usd) : Math.round(sPrice * 1.85)

      return {
        id: dbTrip.slug || tripParam,
        slug: dbTrip.slug || tripParam,
        title: dbTrip.name || 'Custom Private Transfer',
        description: dbTrip.description || '',
        category: dbTrip.category || 'intercity',
        imageUrl: dbTrip.image_url || '/images/hero-1.webp',
        badge: dbTrip.badge || 'Popular Route',
        duration: dbTrip.duration || '3 - 4 hrs',
        distance: dbTrip.distance || '235 km',
        allowRoundTrip: dbTrip.category === 'intercity' ? (dbTrip.allow_roundtrip !== false) : false,
        pickup: dbTrip.pickup_default || dbTrip.name?.split('↔')[0]?.trim() || '',
        dropoff: dbTrip.dropoff_default || dbTrip.name?.split('↔')[1]?.trim() || '',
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
          'Door-to-door private hotel transfer',
        ],
        translations: dbTrip.translations,
      }
    }

    return STATIC_TRIPS[0]
  }, [tripParam, dbTrip])

  return (
    <main className="min-h-screen bg-sand/20 py-20 sm:py-28 px-4 sm:px-6">
      <SeoHead
        title="Book Your Private Egypt Chauffeur Ride · Submarina Trips"
        description="Book your private airport transfer, intercity journey or over-day excursion across Egypt with Submarina Trips. 100% fixed USD cash rates and zero advance deposit."
        lang={lang}
        path="book"
      />

      <div className="mx-auto max-w-4xl">
        {/* Back Link to Trips */}
        <div className="mb-6">
          <Link
            to={`/${lang}#trips`}
            className="inline-flex items-center gap-2 text-xs font-bold text-nile hover:text-ink transition-colors"
          >
            <ArrowLeft className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`} />
            <span>{t('trips.tabAll')}</span>
          </Link>
        </div>

        {/* Page Header */}
        <div className="mb-8 text-center max-w-2xl mx-auto">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-nile/10 text-nile px-3.5 py-1 text-xs font-bold uppercase tracking-wider mb-2">
            <Award className="h-3.5 w-3.5" />
            <span>Direct Cash USD · No Advance Deposit</span>
          </span>
          <h1 className="text-2xl sm:text-4xl font-black text-ink tracking-tight">
            {t('booking.heading')}
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-muted">
            {t('booking.sub')}
          </p>

          {/* Value Badges */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-[11px] font-semibold text-ink/80">
            <span className="flex items-center gap-1 bg-white px-3 py-1 rounded-full border border-ink/10 shadow-xs">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              <span>{t('fleet.f1.title')}</span>
            </span>
            <span className="flex items-center gap-1 bg-white px-3 py-1 rounded-full border border-ink/10 shadow-xs">
              <Clock className="h-3.5 w-3.5 text-blue-600" />
              <span>{t('trips.doorToDoor')}</span>
            </span>
            <span className="flex items-center gap-1 bg-white px-3 py-1 rounded-full border border-ink/10 shadow-xs">
              <CheckCircle className="h-3.5 w-3.5 text-amber-600" />
              <span>{t('fleet.f5.title')}</span>
            </span>
          </div>
        </div>

        {/* Dedicated Booking Form Component */}
        <div className="shadow-xl rounded-3xl overflow-hidden bg-white">
          <BookingForm selectedTrip={initialTrip} initialVehicle={carParam} />
        </div>
      </div>
    </main>
  )
}
