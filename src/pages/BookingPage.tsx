import { useMemo } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { STATIC_TRIPS } from '../data/trips'
import { useI18n } from '../context/I18nContext'
import BookingForm from '../components/BookingForm'
import SeoHead from '../components/SeoHead'
import { ShieldCheck, ArrowLeft, Clock, Award, CheckCircle } from 'lucide-react'

export default function BookingPage() {
  const { t, lang, isRtl } = useI18n()
  const [searchParams] = useSearchParams()
  const tripParam = searchParams.get('trip')

  const initialTrip = useMemo(() => {
    if (!tripParam) return STATIC_TRIPS[0]
    return (
      STATIC_TRIPS.find((t) => t.slug === tripParam || t.id === tripParam) ||
      STATIC_TRIPS[0]
    )
  }, [tripParam])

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
            <span>Back to All Trips & Excursions</span>
          </Link>
        </div>

        {/* Page Header */}
        <div className="mb-8 text-center max-w-2xl mx-auto">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-nile/10 text-nile px-3.5 py-1 text-xs font-bold uppercase tracking-wider mb-2">
            <Award className="h-3.5 w-3.5" />
            <span>Direct Cash USD · No Advance Deposit</span>
          </span>
          <h1 className="text-2xl sm:text-4xl font-black text-ink tracking-tight">
            Reserve Your Private Chauffeur
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-muted">
            Customize your journey, select vehicle class, and receive instant booking confirmation in 2 quick steps.
          </p>

          {/* Value Badges */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-[11px] font-semibold text-ink/80">
            <span className="flex items-center gap-1 bg-white px-3 py-1 rounded-full border border-ink/10 shadow-xs">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              <span>Free "Meet & Greet"</span>
            </span>
            <span className="flex items-center gap-1 bg-white px-3 py-1 rounded-full border border-ink/10 shadow-xs">
              <Clock className="h-3.5 w-3.5 text-blue-600" />
              <span>3-Hour Advance Pickup</span>
            </span>
            <span className="flex items-center gap-1 bg-white px-3 py-1 rounded-full border border-ink/10 shadow-xs">
              <CheckCircle className="h-3.5 w-3.5 text-amber-600" />
              <span>Pay Driver in Cash USD</span>
            </span>
          </div>
        </div>

        {/* Dedicated Booking Form Component */}
        <div className="shadow-xl rounded-3xl overflow-hidden">
          <BookingForm selectedTrip={initialTrip} />
        </div>
      </div>
    </main>
  )
}
