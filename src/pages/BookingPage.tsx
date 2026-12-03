import { useState, useEffect } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import type { TripCard, VehicleType } from '../data/trips'
import { useI18n } from '../context/I18nContext'
import { supabase, Destination, resolveDriverPhone } from '../lib/supabase'
import { buildTripCard, filterActiveDestinations } from '../lib/destinations'
import BookingForm from '../components/BookingForm'
import SeoHead from '../components/SeoHead'
import { ShieldCheck, ArrowLeft, Clock, Award, CheckCircle, MessageCircle, AlertCircle } from 'lucide-react'

export default function BookingPage() {
  const { t, lang, isRtl } = useI18n()
  const [searchParams] = useSearchParams()
  const tripParam = searchParams.get('trip')
  const carParam = (searchParams.get('car') as VehicleType) || 'sedan'
  const [selectedTrip, setSelectedTrip] = useState<TripCard | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const driverPhone = resolveDriverPhone()

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(false)

    async function loadDestination() {
      try {
        const { data, error: dbErr } = await supabase
          .from('destinations')
          .select('*')
          .eq('is_active', true)
          .order('sort_order', { ascending: true })

        if (!active) return

        if (dbErr || !data) {
          console.warn('[BookingPage] Database fetch notice:', dbErr)
          setError(true)
          setLoading(false)
          return
        }

        const validTrips = filterActiveDestinations(data as Destination[])
        if (validTrips.length === 0) {
          setError(true)
          setLoading(false)
          return
        }

        if (tripParam) {
          const match = validTrips.find((d) => d.slug === tripParam)
          if (match) {
            setSelectedTrip(buildTripCard(match))
          } else {
            // Fallback to first valid route if requested slug was not found
            setSelectedTrip(buildTripCard(validTrips[0]))
          }
        } else {
          // Default to first valid route when visiting /book directly
          setSelectedTrip(buildTripCard(validTrips[0]))
        }

        setLoading(false)
      } catch (err) {
        console.error('[BookingPage] Load error:', err)
        if (active) {
          setError(true)
          setLoading(false)
        }
      }
    }

    loadDestination()
    return () => {
      active = false
    }
  }, [tripParam])

  return (
    <main className="min-h-screen bg-sand/20 py-20 sm:py-28 px-4 sm:px-6 overflow-x-hidden">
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
          {error ? (
            <div className="p-8 sm:p-12 text-center">
              <AlertCircle className="mx-auto h-12 w-12 text-amber-500 mb-3" />
              <h2 className="text-xl font-bold text-ink mb-2">
                {lang === 'ar'
                  ? 'الأسعار غير متوفرة حالياً، يرجى التواصل معنا عبر واتساب'
                  : 'Prices are temporarily unavailable, please contact us on WhatsApp'}
              </h2>
              <p className="text-xs text-muted mb-6 max-w-md mx-auto">
                {lang === 'ar'
                  ? 'يتم تحديث الأسعار حالياً من قاعدة البيانات. يرجى مراسلة السواق مباشرة للحصول على الأسعار وتأكيد الحجز الفوري.'
                  : 'We could not load real-time database rates at this moment. Please message our driver team directly for immediate assistance and booking.'}
              </p>
              <a
                href={`https://wa.me/${driverPhone}?text=${encodeURIComponent(
                  lang === 'ar'
                    ? 'مرحباً كابتن مصطفى! أود الاستفسار عن حجز رحلة مع سوبمارينا تريبس.'
                    : 'Hello Submarina Trips! I would like to inquire about booking a transfer.'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-6 py-3 text-sm shadow-md transition-all"
              >
                <MessageCircle className="h-4 w-4 fill-white" />
                <span>{lang === 'ar' ? 'تواصل عبر واتساب' : 'Chat on WhatsApp'}</span>
              </a>
            </div>
          ) : loading ? (
            <div className="p-12 text-center text-muted">
              <div className="h-8 w-40 bg-sand rounded mx-auto mb-4 animate-pulse" />
              <div className="h-12 w-3/4 bg-sand rounded mx-auto animate-pulse" />
            </div>
          ) : (
            <BookingForm selectedTrip={selectedTrip} initialVehicle={carParam} />
          )}
        </div>
      </div>
    </main>
  )
}
