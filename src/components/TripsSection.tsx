import { useState } from 'react'
import {
  Clock,
  MapPin,
  ArrowRight,
  Check,
  ShieldCheck,
  Car,
  Users,
  Compass,
  Sparkles,
  Plane,
  Plus,
  Minus,
  Globe,
} from 'lucide-react'
import { STATIC_TRIPS, TripCard, TripCategory } from '../data/trips'
import { getLocalizedTrip } from '../data/tripTranslations'
import { useI18n } from '../context/I18nContext'

interface TripsSectionProps {
  onSelectTrip: (trip: TripCard, vehicle?: 'sedan' | 'luxury' | 'hiace', tripType?: 'one-way' | 'round-trip') => void
}

export default function TripsSection({ onSelectTrip }: TripsSectionProps) {
  const { t, lang, isRtl } = useI18n()
  const [activeTab, setActiveTab] = useState<'all' | TripCategory>('all')
  const [balloonGuests, setBalloonGuests] = useState(2)

  // Localize all trips into the current user language
  const localizedTrips = STATIC_TRIPS.map((tr) => getLocalizedTrip(tr, lang))

  const filteredTrips =
    activeTab === 'all'
      ? localizedTrips
      : localizedTrips.filter((item) => item.category === activeTab)

  const intercityCount = localizedTrips.filter((t) => t.category === 'intercity').length
  const airportCount = localizedTrips.filter((t) => t.category === 'airport').length
  const excursionCount = localizedTrips.filter((t) => t.category === 'excursion').length

  const handleBook = (
    trip: TripCard,
    vehicle: 'sedan' | 'luxury' | 'hiace' = 'sedan',
    tripType: 'one-way' | 'round-trip' = 'one-way'
  ) => {
    onSelectTrip(trip, vehicle, tripType)
    const el = document.getElementById('book')
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' })
    }
  }

  const tabOptions: Array<{
    id: 'all' | TripCategory
    label: string
    count: number
    icon: typeof Globe
  }> = [
    {
      id: 'all',
      label: t('trips.tabAll'),
      count: localizedTrips.length,
      icon: Globe,
    },
    {
      id: 'intercity',
      label: t('trips.tabIntercity'),
      count: intercityCount,
      icon: Car,
    },
    {
      id: 'airport',
      label: t('trips.tabAirports'),
      count: airportCount,
      icon: Plane,
    },
    {
      id: 'excursion',
      label: t('trips.tabExcursions'),
      count: excursionCount,
      icon: Sparkles,
    },
  ]

  return (
    <section id="trips" className="py-12 sm:py-24 px-4 sm:px-6 bg-paper">
      <div className="mx-auto max-w-[1280px]">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 pb-6 sm:pb-8 border-b border-ink/10">
          <div className="max-w-2xl">
            <p className="label text-nile">{t('trips.label')}</p>
            <h2 className="mt-1.5 text-2xl sm:text-4xl lg:text-5xl font-black leading-tight text-ink">
              {t('trips.heading')}
            </h2>
          </div>

          {/* Redesigned Modern Executive Category Tabs Bar */}
          <div className="w-full lg:w-auto overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 py-1">
            <div className="inline-flex min-w-max items-center gap-1.5 p-1.5 rounded-2xl bg-sand/70 backdrop-blur-sm border border-ink/10 shadow-inner">
              {tabOptions.map((tab) => {
                const IconComponent = tab.icon
                const isActive = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all duration-200 shrink-0 select-none ${
                      isActive
                        ? 'bg-nile text-white shadow-md ring-2 ring-nile/20 scale-[1.02]'
                        : 'text-ink/80 hover:text-ink hover:bg-white/80'
                    }`}
                  >
                    <IconComponent className={`h-4 w-4 shrink-0 ${isActive ? 'text-amber-300' : 'text-nile'}`} />
                    <span>{tab.label}</span>
                    <span
                      className={`text-[11px] font-black px-2 py-0.5 rounded-full transition-colors ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-black/5 text-muted'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Trips List - Horizontal swipe on mobile (right and left), responsive grid on desktop */}
        <div className="mt-8 sm:mt-12 flex sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-8 overflow-x-auto sm:overflow-visible pb-5 sm:pb-0 snap-x snap-mandatory no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
          {filteredTrips.map((trip) => {
            const isBalloon = trip.id === 'luxor-hot-air-balloon'
            const balloonTotal = (trip.perPersonRate || 70) * balloonGuests

            return (
              <article
                key={trip.id}
                className="group flex flex-col overflow-hidden rounded-3xl bg-white border border-ink/10 shadow-sm transition-all duration-300 hover:shadow-2xl hover:border-nile/40 hover:-translate-y-1 w-[88vw] max-w-[360px] sm:w-auto sm:max-w-none shrink-0 sm:shrink snap-center"
              >
                {/* Image Banner */}
                <div className="relative h-48 sm:h-52 w-full overflow-hidden bg-ink/20">
                  <img
                    src={trip.imageUrl}
                    alt={trip.title}
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    loading="lazy"
                    decoding="async"
                    width="800"
                    height="400"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />

                  {/* Badge */}
                  {trip.badge && (
                    <span className="absolute top-3 left-3 rtl:left-auto rtl:right-3 rounded-full bg-nile px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white shadow-md">
                      {trip.badge}
                    </span>
                  )}

                  {/* Complimentary Meet & Greet Badge - Airport Only */}
                  {trip.category === 'airport' && (
                    <span className="absolute top-3 right-3 rtl:right-auto rtl:left-3 rounded-full bg-black/60 backdrop-blur-md px-2.5 py-0.5 text-[10px] font-semibold text-amber-300 flex items-center gap-1 border border-white/10 shadow">
                      <ShieldCheck className="h-3 w-3 text-amber-400" />
                      <span>{t('trips.meetAndGreet')}</span>
                    </span>
                  )}
                </div>

                {/* Card Body */}
                <div className="flex flex-1 flex-col p-5 sm:p-6">
                  {/* Route points */}
                  <div className="flex items-center gap-1.5 text-xs font-bold text-nile">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">
                      {trip.pickup} {isRtl ? '←' : '→'} {trip.dropoff}
                    </span>
                  </div>

                  {/* Title */}
                  <h3 className="mt-1.5 text-lg sm:text-xl font-bold leading-snug text-ink group-hover:text-nile transition-colors">
                    {trip.title}
                  </h3>

                  {/* Description */}
                  <p className="mt-1.5 text-xs text-muted leading-relaxed line-clamp-2">
                    {trip.description}
                  </p>

                  {/* Landmarks / Highlights list */}
                  {trip.landmarks && trip.landmarks.length > 0 ? (
                    <div className="mt-3 rounded-2xl bg-sand/40 p-3 border border-ink/5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-nile mb-1.5">
                        {t('trips.includedLandmarks')}
                      </p>
                      <ul className="space-y-1 text-xs text-ink/80">
                        {trip.landmarks.map((landmark, idx) => (
                          <li key={idx} className="flex items-center gap-1.5">
                            <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                            <span>{landmark}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <ul className="mt-3 space-y-1 text-xs text-ink/80">
                      {trip.highlights.slice(0, 3).map((h, i) => (
                        <li key={i} className="flex items-center gap-1.5">
                          <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                          <span className="truncate">{h}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {/* Hot Air Balloon Interactive Guest Counter */}
                  {isBalloon && (
                    <div className="mt-3 rounded-2xl bg-amber-500/10 p-3 border border-amber-500/20">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-xs font-bold text-amber-950">
                            {t('trips.counterTitle')}
                          </p>
                          <p className="text-[11px] text-amber-900/80">{t('trips.perPassenger')}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setBalloonGuests((g) => Math.max(1, g - 1))}
                            className="h-7 w-7 rounded-full bg-white border border-amber-300 flex items-center justify-center text-ink hover:bg-amber-100"
                            aria-label="Decrease guests"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-5 text-center text-xs font-bold text-ink">
                            {balloonGuests}
                          </span>
                          <button
                            type="button"
                            onClick={() => setBalloonGuests((g) => Math.min(20, g + 1))}
                            className="h-7 w-7 rounded-full bg-white border border-amber-300 flex items-center justify-center text-ink hover:bg-amber-100"
                            aria-label="Increase guests"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                      <div className="mt-2 pt-2 border-t border-amber-500/20 flex items-center justify-between text-xs">
                        <span className="font-semibold text-amber-950">
                          {t('trips.totalForGuests').replace('{n}', String(balloonGuests))}
                        </span>
                        <span className="text-base font-black text-amber-950">${balloonTotal} USD</span>
                      </div>
                    </div>
                  )}

                  {/* Vehicle Rates Matrix (for Intercity and Airport routes) */}
                  {!isBalloon && (trip.category === 'intercity' || trip.category === 'airport') && (
                    <div className="mt-4 rounded-2xl bg-sand/50 p-2.5 border border-ink/10 space-y-1.5 text-xs">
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

                      {/* Luxury Car if available */}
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

                      {/* HiAce Van if available */}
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
                  <div className="mt-auto pt-4 border-t border-ink/10 flex items-center justify-between gap-3">
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-muted">
                        {isBalloon ? t('trips.perPerson') : t('trips.estimated')}
                      </span>
                      <span className="block text-xl font-black text-ink">
                        ${trip.sedanPrice.oneWay}
                        {isBalloon && (
                          <span className="text-xs font-normal text-muted ml-1 rtl:ml-0 rtl:mr-1">USD {t('trips.perPersonShort')}</span>
                        )}
                        {!isBalloon && <span className="text-xs font-bold text-muted ml-1 rtl:ml-0 rtl:mr-1">USD</span>}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleBook(trip, 'sedan', 'one-way')}
                      className="inline-flex items-center gap-1.5 rounded-full bg-nile px-5 py-2.5 text-xs font-bold text-white transition-all hover:bg-ink shadow-md"
                    >
                      <span>{t('trips.bookBtn')}</span>
                      <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
