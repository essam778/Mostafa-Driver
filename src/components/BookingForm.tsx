import { FormEvent, useEffect, useState, useMemo, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { STATIC_TRIPS, TripCard, VehicleType, TripType } from '../data/trips'
import { getLocalizedTrip } from '../data/tripTranslations'
import { useI18n } from '../context/I18nContext'
import { sendDriverBookingEmail } from '../lib/email'
import {
  ShieldAlert,
  Compass,
  Users,
  Luggage,
  ArrowLeft,
  ArrowRight,
  Minus,
  Plus,
  UserCheck,
  ShieldCheck,
  Car,
  Clock,
  MapPin,
  Check,
  Mail,
  Phone,
  Calendar,
  AlertCircle,
  ChevronDown,
  Plane,
  Sparkles,
  Search,
} from 'lucide-react'

interface BookingFormProps {
  selectedTrip?: TripCard | null
  initialVehicle?: VehicleType
  initialTripType?: TripType
  onClearSelectedTrip?: () => void
}

function toLocalInput(date: Date) {
  const tz = date.getTimezoneOffset()
  return new Date(date.getTime() - tz * 60000).toISOString().slice(0, 16)
}

export default function BookingForm({
  selectedTrip: propSelectedTrip,
  initialVehicle = 'sedan',
  initialTripType = 'one-way',
  onClearSelectedTrip,
}: BookingFormProps) {
  const nav = useNavigate()
  const { t, lang, isRtl } = useI18n()
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [user, setUser] = useState<any>(null)
  const [step, setStep] = useState<1 | 2>(1)

  // Active chosen trip
  const [activeTrip, setActiveTrip] = useState<TripCard>(() => propSelectedTrip || STATIC_TRIPS[0])
  const [vehicle, setVehicle] = useState<VehicleType>(initialVehicle)
  const [tripType, setTripType] = useState<TripType>(initialTripType)

  // Form Fields
  const [pickup, setPickup] = useState<string>(activeTrip.pickup)
  const [dropoff, setDropoff] = useState<string>(activeTrip.dropoff)
  const [when, setWhen] = useState<string>('')
  const [passengers, setPassengers] = useState(2)
  const [bags, setBags] = useState(1)

  // Dynamic DB Routes
  const [dbTrips, setDbTrips] = useState<any[]>([])

  useEffect(() => {
    supabase
      .from('destinations')
      .select('*')
      .not('slug', 'ilike', 'tourist-photo-%')
      .not('slug', 'ilike', 'fleet-photo-%')
      .then(
        ({ data }) => {
          if (data && data.length > 0) setDbTrips(data)
        },
        (err: unknown) => {
          console.warn('[BookingForm] DB routes load notice:', err)
        }
      )
  }, [])

  const allTrips = useMemo<TripCard[]>(() => {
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
        dbId: override.id,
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
        translations: override.translations,
      }
    })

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
          allowRoundTrip: d.allow_roundtrip != null ? Boolean(d.allow_roundtrip) : true,
          dbId: d.id,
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
          translations: d.translations,
        }
      })

    return [...staticMerged, ...customRoutes]
  }, [dbTrips])

  // Contact Info
  const [guestName, setGuestName] = useState<string>('')
  const [guestEmail, setGuestEmail] = useState<string>('')
  const [phone, setPhone] = useState<string>('')
  const [notes, setNotes] = useState<string>('')

  // Route Picker UI State
  const routeDropdownRef = useRef<HTMLDivElement>(null)
  const [routePickerOpen, setRoutePickerOpen] = useState(false)
  const [routeCategoryFilter, setRouteCategoryFilter] = useState<'all' | 'intercity' | 'airport' | 'excursion'>('all')
  const [routeSearchQuery, setRouteSearchQuery] = useState('')

  // Close route picker when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (routeDropdownRef.current && !routeDropdownRef.current.contains(event.target as Node)) {
        setRoutePickerOpen(false)
      }
    }
    if (routePickerOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [routePickerOpen])

  // Sync if propSelectedTrip changes externally
  useEffect(() => {
    if (propSelectedTrip) {
      setActiveTrip(propSelectedTrip)
      setPickup(propSelectedTrip.pickup)
      setDropoff(propSelectedTrip.dropoff)
      if (initialVehicle) setVehicle(initialVehicle)
      setTripType(
        propSelectedTrip.category === 'excursion'
          ? 'round-trip'
          : propSelectedTrip.category === 'airport'
          ? 'one-way'
          : propSelectedTrip.allowRoundTrip
          ? initialTripType
          : 'one-way'
      )
      setStep(1)
    }
  }, [propSelectedTrip, initialTripType, initialVehicle])

  // Fetch logged in user details if available
  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user: u } }) => {
      if (u) {
        setUser(u)
        setGuestEmail((prev) => prev || u.email || '')
        if (u.user_metadata?.full_name) {
          setGuestName((prev) => prev || u.user_metadata.full_name)
        }
        if (u.user_metadata?.phone) {
          setPhone((prev) => prev || u.user_metadata.phone)
        }
      }
    })
  }, [])

  // Dynamic Price Calculation in USD
  const calculatedPrice = useMemo(() => {
    if (activeTrip.isPerPerson && activeTrip.perPersonRate) {
      return activeTrip.perPersonRate * passengers
    }

    if (vehicle === 'luxury' && activeTrip.luxuryPrice) {
      return tripType === 'round-trip' && activeTrip.allowRoundTrip && activeTrip.luxuryPrice.roundTrip
        ? activeTrip.luxuryPrice.roundTrip
        : activeTrip.luxuryPrice.oneWay
    }

    if (vehicle === 'hiace' && activeTrip.hiacePrice) {
      return tripType === 'round-trip' && activeTrip.allowRoundTrip && activeTrip.hiacePrice.roundTrip
        ? activeTrip.hiacePrice.roundTrip
        : activeTrip.hiacePrice.oneWay
    }

    // Default Sedan
    return tripType === 'round-trip' && activeTrip.allowRoundTrip && activeTrip.sedanPrice.roundTrip
      ? activeTrip.sedanPrice.roundTrip
      : activeTrip.sedanPrice.oneWay
  }, [activeTrip, vehicle, tripType, passengers])

  // Allow same-day / immediate pickups without arbitrary time barriers
  const minWhen = toLocalInput(new Date(Date.now() - 10 * 60 * 1000))

  function handleSelectRoute(tripId: string) {
    const found = allTrips.find((t) => t.id === tripId)
    if (found) {
      setActiveTrip(found)
      setPickup(found.pickup)
      setDropoff(found.dropoff)
      // Reset vehicle if selected vehicle is not available on this route
      if (vehicle === 'hiace' && !found.hiacePrice) {
        setVehicle('sedan')
      }
      if (vehicle === 'luxury' && !found.luxuryPrice) {
        setVehicle('sedan')
      }
      if (!found.allowRoundTrip) {
        setTripType('one-way')
      }
    }
  }

  function validateStep1(): string | null {
    if (!pickup.trim()) return 'Please enter a pickup location.'
    if (!dropoff.trim()) return 'Please enter a dropoff destination.'
    if (!when) return 'Please choose a pickup date and time.'
    if (new Date(when).getTime() < Date.now() - 30 * 60 * 1000) {
      return 'Pickup date and time cannot be in the past.'
    }
    if (passengers < 1 || passengers > 15) return 'Travelers must be between 1 and 15.'
    if (bags < 0 || bags > 15) return 'Luggage bags must be between 0 and 15.'
    return null
  }

  function goNext() {
    const problem = validateStep1()
    if (problem) {
      setErr(problem)
      return
    }
    setErr('')
    setStep(2)
  }

  async function submitBooking(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setErr('')

    const step1Problem = validateStep1()
    if (step1Problem) {
      setErr(step1Problem)
      setStep(1)
      return
    }
    if (!guestName.trim()) {
      setErr('Please enter the lead traveler full name.')
      return
    }
    if (phone.replace(/\D/g, '').length < 6) {
      setErr('Please enter a valid WhatsApp or phone number.')
      return
    }

    const f = new FormData(e.currentTarget)
    if (f.get('website')) return // honeypot

    setBusy(true)

    // Format rich metadata into notes to ensure full backwards and forward compatibility
    const structuredNotes = `[Vehicle: ${vehicle.toUpperCase()} | Trip: ${tripType.toUpperCase()} | Total: $${calculatedPrice} USD | Service: Meet & Greet Included] ${
      notes.trim() ? `• Guest notes: ${notes.trim()}` : ''
    }`.trim()

    const params: {
      p_destination: string | null
      p_pickup: string
      p_dropoff: string
      p_pickup_at: string
      p_passengers: number
      p_bags: number
      p_name: string
      p_phone: string
      p_email: string | null
      p_notes: string
    } = {
      p_destination: activeTrip.dbId || null,
      p_pickup: pickup.trim(),
      p_dropoff: dropoff.trim(),
      p_pickup_at: new Date(when).toISOString(),
      p_passengers: passengers,
      p_bags: bags,
      p_name: guestName.trim(),
      p_phone: phone.trim(),
      p_email: guestEmail.trim() || null,
      p_notes: structuredNotes,
    }

    const { data, error } = await supabase.rpc('create_booking', params)

    if (error) {
      setBusy(false)
      return setErr(error.message)
    }

    const token = data as string

    // Dispatch email notification to driver / company
    try {
      await Promise.race([
        sendDriverBookingEmail({
          token,
          guestName: guestName.trim(),
          guestEmail: guestEmail.trim() || null,
          guestPhone: phone.trim(),
          pickupLocation: pickup.trim(),
          dropoffLocation: dropoff.trim(),
          pickupAt: new Date(when).toISOString(),
          passengers,
          bags,
          vehicleType: vehicle,
          tripType,
          priceUsd: calculatedPrice,
          notes: notes.trim() || null,
        }),
        new Promise((resolve) => setTimeout(resolve, 2000)),
      ])
    } catch (dispatchErr) {
      console.warn('[BookingForm] Notification dispatch notice:', dispatchErr)
    }

    setBusy(false)
    nav(`/trip/${token}`)
  }

  return (
    <div className="w-full max-w-full overflow-hidden rounded-3xl bg-white p-5 sm:p-9 shadow-2xl border border-ink/10">
      {/* Signed-in Traveler Alert */}
      {user && (
        <div className="mb-6 flex items-center gap-2.5 rounded-2xl bg-emerald-50 px-4 py-3 text-xs sm:text-sm font-medium text-emerald-900 border border-emerald-200">
          <UserCheck className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>
            {t('booking.signedInAs')}{' '}
            <strong className="font-bold text-emerald-950">
              {user.user_metadata?.full_name || user.email?.split('@')[0] || 'Traveler'}
            </strong>
            . {t('booking.tripAutoLink')}
          </span>
        </div>
      )}

      {/* Selected Route Banner */}
      <div className="mb-6 flex items-center justify-between gap-3 rounded-2xl bg-sand/70 p-4 border border-ink/10">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-nile text-white shadow">
            <Car className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] uppercase font-bold tracking-wider text-nile">
              {t('booking.selectedRoute')}
            </p>
            <h4 className="truncate font-black text-sm sm:text-base text-ink">
              {getLocalizedTrip(activeTrip, lang).title}
            </h4>
          </div>
        </div>
        {onClearSelectedTrip && (
          <button
            type="button"
            onClick={onClearSelectedTrip}
            className="shrink-0 rounded-full bg-white px-3 py-1 text-xs font-bold text-muted hover:text-ink shadow-sm transition-colors"
          >
            {t('booking.changeRoute')}
          </button>
        )}
      </div>

      {/* Progress Steps Header */}
      <div className="mb-8 flex items-center justify-between border-b border-ink/10 pb-4">
        <div className="flex items-center gap-3">
          <span
            className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
              step === 1 ? 'bg-nile text-white shadow-sm' : 'bg-emerald-600 text-white'
            }`}
          >
            {step === 1 ? '1' : <Check className="h-4 w-4" />}
          </span>
          <span className={`text-xs sm:text-sm font-bold ${step === 1 ? 'text-ink' : 'text-muted'}`}>
            {t('booking.step1')}
          </span>
        </div>

        <div className="h-0.5 w-12 sm:w-20 bg-ink/10" />

        <div className="flex items-center gap-3">
          <span
            className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
              step === 2 ? 'bg-nile text-white shadow-sm' : 'bg-sand text-muted'
            }`}
          >
            2
          </span>
          <span className={`text-xs sm:text-sm font-bold ${step === 2 ? 'text-ink' : 'text-muted'}`}>
            {t('booking.step2')}
          </span>
        </div>
      </div>

      {/* Error Alert */}
      {err && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl bg-red-50 p-4 text-xs font-semibold text-red-900 border border-red-200">
          <ShieldAlert className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
          <span>{err}</span>
        </div>
      )}

      {/* Booking Form Body */}
      <form onSubmit={submitBooking}>
        <input type="text" name="website" className="hidden" tabIndex={-1} autoComplete="off" />

        {/* ================= STEP 1: TRIP & VEHICLE SELECTION ================= */}
        {step === 1 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* Custom Route Selector Dropdown */}
            <div className="relative" ref={routeDropdownRef}>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-muted">
                  {t('booking.chooseRoute')}
                </label>
                <span className="text-[11px] font-semibold text-nile">
                  {allTrips.length} Routes &amp; Excursions
                </span>
              </div>

              {/* Main Selector Trigger Button */}
              <button
                type="button"
                onClick={() => setRoutePickerOpen((prev) => !prev)}
                className={`w-full rounded-2xl border-2 transition-all p-3 sm:p-4 text-left flex items-center justify-between gap-3 shadow-xs ${
                  routePickerOpen
                    ? 'border-nile ring-4 ring-nile/10 bg-white'
                    : 'border-ink/15 bg-sand/30 hover:bg-white hover:border-nile/50'
                }`}
                aria-expanded={routePickerOpen}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-xs ${
                      activeTrip.category === 'airport'
                        ? 'bg-blue-600'
                        : activeTrip.category === 'excursion'
                        ? 'bg-amber-600'
                        : 'bg-nile'
                    }`}
                  >
                    {activeTrip.category === 'airport' ? (
                      <Plane className="h-5 w-5" />
                    ) : activeTrip.category === 'excursion' ? (
                      <Sparkles className="h-5 w-5" />
                    ) : (
                      <Car className="h-5 w-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-black text-xs sm:text-sm text-ink truncate block">
                        {getLocalizedTrip(activeTrip, lang).title}
                      </span>
                      {activeTrip.badge && (
                        <span className="hidden sm:inline-block text-[10px] font-bold px-2 py-0.5 rounded-full bg-sand text-ink/70 shrink-0">
                          {activeTrip.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-muted truncate mt-0.5">
                      {activeTrip.pickup} → {activeTrip.dropoff}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right">
                    <span className="block text-xs sm:text-sm font-black text-nile">
                      {activeTrip.isPerPerson
                        ? `$${activeTrip.perPersonRate} USD`
                        : `$${activeTrip.sedanPrice.oneWay} USD`}
                    </span>
                    <span className="block text-[10px] text-muted">
                      {activeTrip.isPerPerson ? '/ person' : 'One-way'}
                    </span>
                  </div>
                  <div
                    className={`p-1.5 rounded-lg bg-sand/60 transition-transform duration-200 ${
                      routePickerOpen ? 'rotate-180 bg-nile/10 text-nile' : 'text-ink/60'
                    }`}
                  >
                    <ChevronDown className="h-4 w-4" />
                  </div>
                </div>
              </button>

              {/* Dropdown Menu */}
              {routePickerOpen && (
                <div className="absolute left-0 right-0 top-full mt-2 z-40 rounded-2xl bg-white border border-ink/15 shadow-2xl p-3 space-y-2.5 animate-in fade-in zoom-in-95 duration-150 max-w-full">
                  {/* Category Filter Tabs */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
                    <button
                      type="button"
                      onClick={() => setRouteCategoryFilter('all')}
                      className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all ${
                        routeCategoryFilter === 'all'
                          ? 'bg-nile text-white shadow-xs'
                          : 'bg-sand/60 text-ink/70 hover:bg-sand'
                      }`}
                    >
                      All ({allTrips.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setRouteCategoryFilter('intercity')}
                      className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all flex items-center gap-1 ${
                        routeCategoryFilter === 'intercity'
                          ? 'bg-nile text-white shadow-xs'
                          : 'bg-sand/60 text-ink/70 hover:bg-sand'
                      }`}
                    >
                      <Car className="h-3.5 w-3.5" />
                      <span>Intercity</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRouteCategoryFilter('airport')}
                      className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all flex items-center gap-1 ${
                        routeCategoryFilter === 'airport'
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'bg-sand/60 text-ink/70 hover:bg-sand'
                      }`}
                    >
                      <Plane className="h-3.5 w-3.5" />
                      <span>Airports</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRouteCategoryFilter('excursion')}
                      className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all flex items-center gap-1 ${
                        routeCategoryFilter === 'excursion'
                          ? 'bg-amber-600 text-white shadow-xs'
                          : 'bg-sand/60 text-ink/70 hover:bg-sand'
                      }`}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Excursions</span>
                    </button>
                  </div>

                  {/* Search Filter Input */}
                  <div className="relative">
                    <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted" />
                    <input
                      type="text"
                      value={routeSearchQuery}
                      onChange={(e) => setRouteSearchQuery(e.target.value)}
                      placeholder="Search routes by city, airport, temple..."
                      className="w-full rounded-xl border border-ink/15 bg-sand/30 pl-8 pr-3 py-1.5 text-xs text-ink placeholder:text-muted focus:border-nile focus:bg-white focus:outline-none"
                    />
                  </div>

                  {/* Scrollable List of Routes */}
                  <div className="max-h-64 sm:max-h-72 overflow-y-auto space-y-1.5 pr-1 divide-y divide-ink/5">
                    {allTrips.filter((st) => {
                      if (routeCategoryFilter !== 'all' && st.category !== routeCategoryFilter) return false
                      if (routeSearchQuery.trim()) {
                        const q = routeSearchQuery.toLowerCase()
                        const loc = getLocalizedTrip(st, lang)
                        return (
                          st.title.toLowerCase().includes(q) ||
                          loc.title.toLowerCase().includes(q) ||
                          st.pickup.toLowerCase().includes(q) ||
                          st.dropoff.toLowerCase().includes(q)
                        )
                      }
                      return true
                    }).map((st) => {
                      const locSt = getLocalizedTrip(st, lang)
                      const isSelected = activeTrip.id === st.id
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => {
                            handleSelectRoute(st.id)
                            setRoutePickerOpen(false)
                          }}
                          className={`w-full rounded-xl p-2.5 text-left transition-all flex items-center justify-between gap-3 ${
                            isSelected
                              ? 'bg-nile/10 text-nile ring-1 ring-nile/30 font-bold'
                              : 'hover:bg-sand/50 text-ink'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs sm:text-sm font-bold truncate">
                                {locSt.title}
                              </span>
                              {st.badge && (
                                <span className="text-[9px] font-semibold px-1.5 py-0.2 rounded bg-sand text-ink/70 shrink-0">
                                  {st.badge}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-muted truncate mt-0.5">
                              {st.pickup} → {st.dropoff}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-xs font-black text-nile">
                              ${st.isPerPerson ? st.perPersonRate : st.sedanPrice.oneWay} USD
                            </span>
                            {isSelected && <Check className="h-4 w-4 text-nile" />}
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Vehicle Type Selection */}
            {!activeTrip.isPerPerson && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-2.5">
                  {t('booking.vehicleType')}
                </label>
                <div className="grid gap-3 sm:grid-cols-3">
                  {/* Sedan Option */}
                  <button
                    type="button"
                    onClick={() => setVehicle('sedan')}
                    className={`flex flex-col items-start rounded-2xl p-3.5 border text-left transition-all ${
                      vehicle === 'sedan'
                        ? 'border-nile bg-nile/5 ring-2 ring-nile/30 shadow-sm'
                        : 'border-ink/10 bg-white hover:bg-sand/40'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between mb-1.5">
                      <span className="font-bold text-xs sm:text-sm text-ink flex items-center gap-1.5">
                        <Car className="h-4 w-4 text-nile" />
                        {t('booking.vehSedanTitle')}
                      </span>
                      <span className="text-xs font-black text-nile">
                        ${tripType === 'round-trip' && activeTrip.allowRoundTrip && activeTrip.sedanPrice.roundTrip ? activeTrip.sedanPrice.roundTrip : activeTrip.sedanPrice.oneWay} USD
                      </span>
                    </div>
                    <p className="text-[11px] text-muted">{t('booking.vehSedanSub')}</p>
                  </button>

                  {/* Luxury Car Option */}
                  {activeTrip.luxuryPrice ? (
                    <button
                      type="button"
                      onClick={() => setVehicle('luxury')}
                      className={`flex flex-col items-start rounded-2xl p-3.5 border text-left transition-all ${
                        vehicle === 'luxury'
                          ? 'border-nile bg-nile/5 ring-2 ring-nile/30 shadow-sm'
                          : 'border-ink/10 bg-white hover:bg-sand/40'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between mb-1.5">
                        <span className="font-bold text-xs sm:text-sm text-ink flex items-center gap-1.5">
                          <Car className="h-4 w-4 text-nile" />
                          {t('booking.vehLuxuryTitle')}
                        </span>
                        <span className="text-xs font-black text-nile">
                          ${tripType === 'round-trip' && activeTrip.allowRoundTrip && activeTrip.luxuryPrice.roundTrip ? activeTrip.luxuryPrice.roundTrip : activeTrip.luxuryPrice.oneWay} USD
                        </span>
                      </div>
                      <p className="text-[11px] text-muted">{t('booking.vehLuxurySub')}</p>
                    </button>
                  ) : (
                    <div className="flex flex-col items-start rounded-2xl p-3.5 border border-dashed border-ink/15 bg-sand/20 opacity-50">
                      <span className="font-bold text-xs text-muted">{t('booking.vehLuxuryTitle')}</span>
                      <p className="text-[11px] text-muted">{t('booking.notOffered')}</p>
                    </div>
                  )}

                  {/* HiAce Van Option */}
                  {activeTrip.hiacePrice ? (
                    <button
                      type="button"
                      onClick={() => setVehicle('hiace')}
                      className={`flex flex-col items-start rounded-2xl p-3.5 border text-left transition-all ${
                        vehicle === 'hiace'
                          ? 'border-nile bg-nile/5 ring-2 ring-nile/30 shadow-sm'
                          : 'border-ink/10 bg-white hover:bg-sand/40'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between mb-1.5">
                        <span className="font-bold text-xs sm:text-sm text-ink flex items-center gap-1.5">
                          <Car className="h-4 w-4 text-nile" />
                          {t('booking.vehHiAceTitle')}
                        </span>
                        <span className="text-xs font-black text-nile">
                          ${tripType === 'round-trip' && activeTrip.allowRoundTrip && activeTrip.hiacePrice.roundTrip ? activeTrip.hiacePrice.roundTrip : activeTrip.hiacePrice.oneWay} USD
                        </span>
                      </div>
                      <p className="text-[11px] text-muted">{t('booking.vehHiAceSub')}</p>
                    </button>
                  ) : (
                    <div className="flex flex-col items-start rounded-2xl p-3.5 border border-dashed border-ink/15 bg-sand/20 opacity-50">
                      <span className="font-bold text-xs text-muted">{t('booking.vehHiAceTitle')}</span>
                      <p className="text-[11px] text-muted">{t('booking.notOffered')}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Trip Type (One-Way vs Round-Trip) */}
            {activeTrip.category === 'excursion' ? (
              <div className="rounded-2xl bg-amber-50 border border-amber-200/80 p-3.5 flex items-center gap-2.5 text-xs font-bold text-amber-900 shadow-xs">
                <ShieldCheck className="h-4 w-4 text-amber-600 shrink-0" />
                <span>{t('trips.excursionIncluded')}</span>
              </div>
            ) : activeTrip.category === 'airport' ? (
              <div className="rounded-2xl bg-blue-50 border border-blue-200/80 p-3.5 flex items-center gap-2.5 text-xs font-bold text-blue-900 shadow-xs">
                <Car className="h-4 w-4 text-blue-600 shrink-0" />
                <span>{t('trips.doorToDoor')} · {t('booking.oneWay')}</span>
              </div>
            ) : activeTrip.allowRoundTrip ? (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-2">
                  {t('booking.tripType')}
                </label>
                <div className="grid grid-cols-2 gap-3 max-w-md">
                  <button
                    type="button"
                    onClick={() => setTripType('one-way')}
                    className={`rounded-2xl py-2.5 px-4 text-xs font-bold border transition-all ${
                      tripType === 'one-way'
                        ? 'bg-ink text-white border-ink shadow-sm'
                        : 'bg-white text-ink border-ink/20 hover:bg-sand/40'
                    }`}
                  >
                    {t('booking.oneWay')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTripType('round-trip')}
                    className={`rounded-2xl py-2.5 px-4 text-xs font-bold border transition-all ${
                      tripType === 'round-trip'
                        ? 'bg-ink text-white border-ink shadow-sm'
                        : 'bg-white text-ink border-ink/20 hover:bg-sand/40'
                    }`}
                  >
                    {t('booking.roundTrip')}
                  </button>
                </div>
              </div>
            ) : null}

            {/* Pickup & Dropoff Input Fields */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1.5">
                  {t('booking.pickup')}
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3.5 top-3.5 h-4 w-4 text-nile rtl:left-auto rtl:right-3.5" />
                  <input
                    type="text"
                    required
                    value={pickup}
                    onChange={(e) => setPickup(e.target.value)}
                    placeholder={t('booking.pickupPlaceholder')}
                    className="w-full rounded-2xl border border-ink/20 bg-sand/20 py-3 pl-10 pr-4 text-xs sm:text-sm font-semibold text-ink focus:border-nile focus:bg-white focus:outline-none focus:ring-2 focus:ring-nile/20 rtl:pl-4 rtl:pr-10"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1.5">
                  {t('booking.dropoff')}
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3.5 top-3.5 h-4 w-4 text-amber-600 rtl:left-auto rtl:right-3.5" />
                  <input
                    type="text"
                    required
                    value={dropoff}
                    onChange={(e) => setDropoff(e.target.value)}
                    placeholder={t('booking.dropoffPlaceholder')}
                    className="w-full rounded-2xl border border-ink/20 bg-sand/20 py-3 pl-10 pr-4 text-xs sm:text-sm font-semibold text-ink focus:border-nile focus:bg-white focus:outline-none focus:ring-2 focus:ring-nile/20 rtl:pl-4 rtl:pr-10"
                  />
                </div>
              </div>
            </div>

            {/* Date & Time Picker */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1.5">
                {t('booking.when')}
              </label>
              <div className="relative">
                <Calendar className="absolute left-3.5 top-3.5 h-4 w-4 text-muted rtl:left-auto rtl:right-3.5" />
                <input
                  type="datetime-local"
                  required
                  min={minWhen}
                  value={when}
                  onChange={(e) => setWhen(e.target.value)}
                  className="w-full rounded-2xl border border-ink/20 bg-sand/20 py-3 pl-10 pr-4 text-xs sm:text-sm font-semibold text-ink focus:border-nile focus:bg-white focus:outline-none focus:ring-2 focus:ring-nile/20 rtl:pl-4 rtl:pr-10"
                />
              </div>
            </div>

            {/* Passengers & Luggage Counters */}
            <div className="grid gap-4 sm:grid-cols-2">
              {/* Passengers */}
              <div className="rounded-2xl border border-ink/10 bg-sand/30 p-3.5 flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-ink block">{t('booking.passengers')}</span>
                  <span className="text-[11px] text-muted">
                    {passengers} {t('booking.guests')}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPassengers((p) => Math.max(1, p - 1))}
                    aria-label="Decrease passengers"
                    className="flex h-8 w-8 items-center justify-center rounded-xl bg-white border border-ink/15 text-ink hover:bg-sand transition-colors"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-6 text-center text-xs font-bold text-ink">{passengers}</span>
                  <button
                    type="button"
                    onClick={() => setPassengers((p) => Math.min(15, p + 1))}
                    aria-label="Increase passengers"
                    className="flex h-8 w-8 items-center justify-center rounded-xl bg-white border border-ink/15 text-ink hover:bg-sand transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Luggage Bags */}
              <div className="rounded-2xl border border-ink/10 bg-sand/30 p-3.5 flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-ink block">{t('booking.bags')}</span>
                  <span className="text-[11px] text-muted">
                    {bags} {t('booking.bagsLabel')}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBags((b) => Math.max(0, b - 1))}
                    aria-label="Decrease luggage"
                    className="flex h-8 w-8 items-center justify-center rounded-xl bg-white border border-ink/15 text-ink hover:bg-sand transition-colors"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-6 text-center text-xs font-bold text-ink">{bags}</span>
                  <button
                    type="button"
                    onClick={() => setBags((b) => Math.min(15, b + 1))}
                    aria-label="Increase luggage"
                    className="flex h-8 w-8 items-center justify-center rounded-xl bg-white border border-ink/15 text-ink hover:bg-sand transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Price Summary Box (with Airport Meet & Greet Badge if airport route) */}
            <div className="rounded-2xl bg-sand/60 p-4 border border-ink/10">
              {activeTrip.category === 'airport' && (
                <div className="flex items-center gap-2 text-xs font-bold text-amber-800 mb-2">
                  <ShieldCheck className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                  <span>{t('booking.meetAndGreetNotice')}</span>
                </div>
              )}
              <div className={`flex items-center justify-between gap-4 ${activeTrip.category === 'airport' ? 'border-t border-ink/10 pt-2.5' : ''}`}>
                <div className="min-w-0">
                  <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-muted block">
                    {t('booking.estPrice')}
                  </span>
                  <p className="text-[10px] sm:text-[11px] text-muted/90 leading-tight mt-0.5">{t('booking.ratesNotice')}</p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-xl sm:text-2xl font-black text-ink">${calculatedPrice}</span>
                  <span className="text-xs font-bold text-muted ml-1">USD</span>
                </div>
              </div>
            </div>

            {/* Step 1 Next Button */}
            <button
              type="button"
              onClick={goNext}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-nile p-4 text-sm font-bold text-white shadow-xl hover:bg-ink transition-all duration-200"
            >
              <span>{t('booking.continue')}</span>
              <ArrowRight className="h-4 w-4 rtl:rotate-180" />
            </button>
          </div>
        )}

        {/* ================= STEP 2: TRAVELER CONTACT ================= */}
        {step === 2 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* Quick Summary of Step 1 Selection */}
            <div className="rounded-2xl bg-sand/60 p-4 border border-ink/10 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-ink">
                  {activeTrip.title} ({vehicle.toUpperCase()} · {tripType.toUpperCase()})
                </p>
                <p className="text-[11px] text-muted">
                  {passengers} Guests · {bags} Bags · Total: ${calculatedPrice} USD
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="text-xs font-bold text-nile hover:underline"
              >
                Edit
              </button>
            </div>

            {/* Full Name */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1.5">
                {t('booking.fullName')}
              </label>
              <input
                type="text"
                required
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="e.g. John Smith"
                className="w-full rounded-2xl border border-ink/20 bg-sand/20 p-3.5 text-xs sm:text-sm font-semibold text-ink focus:border-nile focus:bg-white focus:outline-none focus:ring-2 focus:ring-nile/20"
              />
            </div>

            {/* Email Address */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1.5">
                {t('booking.email')}
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-muted rtl:left-auto rtl:right-3.5" />
                <input
                  type="email"
                  required
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full rounded-2xl border border-ink/20 bg-sand/20 py-3.5 pl-10 pr-4 text-xs sm:text-sm font-semibold text-ink focus:border-nile focus:bg-white focus:outline-none focus:ring-2 focus:ring-nile/20 rtl:pl-4 rtl:pr-10"
                />
              </div>
              <p className="mt-1 text-[11px] text-muted">
                An instant booking email notification will also be dispatched directly to the driver team.
              </p>
            </div>

            {/* Phone / WhatsApp */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1.5">
                {t('booking.phone')}
              </label>
              <div className="relative">
                <Phone className="absolute left-3.5 top-3.5 h-4 w-4 text-muted rtl:left-auto rtl:right-3.5" />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 555 123 4567 / +44 7911..."
                  className="w-full rounded-2xl border border-ink/20 bg-sand/20 py-3.5 pl-10 pr-4 text-xs sm:text-sm font-semibold text-ink focus:border-nile focus:bg-white focus:outline-none focus:ring-2 focus:ring-nile/20 rtl:pl-4 rtl:pr-10"
                />
              </div>
            </div>

            {/* Notes / Special Requests */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1.5">
                {t('booking.notes')}
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t('booking.notesPlaceholder')}
                className="w-full rounded-2xl border border-ink/20 bg-sand/20 p-3.5 text-xs sm:text-sm font-semibold text-ink focus:border-nile focus:bg-white focus:outline-none focus:ring-2 focus:ring-nile/20"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="flex items-center gap-1.5 rounded-2xl border border-ink/20 px-5 py-3.5 text-xs font-bold text-ink hover:bg-sand transition-colors"
              >
                <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
                <span>{t('booking.back')}</span>
              </button>

              <button
                type="submit"
                disabled={busy}
                className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-nile p-4 text-sm font-bold text-white shadow-xl hover:bg-ink transition-all disabled:opacity-50"
              >
                {busy ? (
                  <span>{t('booking.submitting')}</span>
                ) : (
                  <>
                    <span>{t('booking.submit')} (${calculatedPrice} USD)</span>
                    <Check className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  )
}
