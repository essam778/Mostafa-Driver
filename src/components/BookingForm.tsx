import { FormEvent, useEffect, useState, useMemo, useRef } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { supabase, Destination, resolveDriverPhone } from '../lib/supabase'
import { TripCard, VehicleType, TripType } from '../data/trips'
import { getLocalizedTrip } from '../data/tripTranslations'
import { useI18n } from '../context/I18nContext'
import { sendDriverBookingEmail } from '../lib/email'
import { buildTripCard, filterActiveDestinations } from '../lib/destinations'
import { APP_CONFIG } from '../lib/config'
import TurnstileWidget, { TurnstileWidgetHandle } from './TurnstileWidget'
import { getLocalizedBookingError } from '../lib/turnstileErrors'
import {
  priceFor,
  availableVehicles,
  availableTripTypes,
  VEHICLE_CAPACITY,
  getAnchorPriceUsd,
  getDiscountBadgeLabel,
} from '../lib/tripPricing'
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
  MessageCircle,
  Wifi,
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

function mapServerError(rawMessage?: string): string {
  const msg = rawMessage || ''
  if (msg.includes('This vehicle or trip type is not available on this route')) {
    return 'The selected vehicle or trip type is not available on this route. Please choose another option or contact us on WhatsApp.'
  }
  if (msg.includes('This route is not available')) {
    return 'This route is currently not available for booking. Please contact us on WhatsApp.'
  }
  if (msg.includes('Too many requests')) {
    return 'Too many booking attempts recently. Please try again later or contact us directly on WhatsApp.'
  }
  if (msg.includes('Pickup time cannot be in the past')) {
    return 'Pickup date and time cannot be in the past. Please choose a future pickup time.'
  }
  if (msg.includes('Invalid number of passengers')) {
    return 'Please specify a valid number of passengers (at least 1).'
  }
  if (msg.includes('Invalid vehicle type') || msg.includes('Invalid trip type')) {
    return 'The selected vehicle or trip type is invalid. Please refresh the page and try again.'
  }
  return 'An error occurred while creating your reservation. Please try again or reach out to us on WhatsApp.'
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
  const driverPhone = resolveDriverPhone()

  // Dynamic DB Routes
  const [dbTrips, setDbTrips] = useState<Destination[] | null>(null)
  const [dbError, setDbError] = useState(false)

  // Active chosen trip
  const [activeTrip, setActiveTrip] = useState<TripCard | null>(() => propSelectedTrip || null)
  const [vehicle, setVehicle] = useState<VehicleType>(initialVehicle)
  const [tripType, setTripType] = useState<TripType>(initialTripType)

  // Form Fields
  const [pickup, setPickup] = useState<string>(propSelectedTrip?.pickup || '')
  const [dropoff, setDropoff] = useState<string>(propSelectedTrip?.dropoff || '')
  const [when, setWhen] = useState<string>('')
  const [passengers, setPassengers] = useState(2)
  const [bags, setBags] = useState(1)

  // Contact Info
  const [guestName, setGuestName] = useState<string>('')
  const [guestEmail, setGuestEmail] = useState<string>('')
  const [phone, setPhone] = useState<string>('')
  const [notes, setNotes] = useState<string>('')

  // Cloudflare Turnstile Verification State
  const turnstileRef = useRef<TurnstileWidgetHandle>(null)
  const [turnstileToken, setTurnstileToken] = useState<string>('')
  const [turnstileError, setTurnstileError] = useState<string>('')

  // Submission Lock, Anti-Abuse & Graceful Turnstile Fallback State
  const submittingRef = useRef(false)
  const formMountedAtRef = useRef<number>(Date.now())
  const submissionIdRef = useRef<string>(
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : 'sub_' + Math.random().toString(36).substring(2) + Date.now().toString(36)
  )
  const [turnstileTimedOut, setTurnstileTimedOut] = useState(false)

  // Track Turnstile widget state with a 6-second timeout
  useEffect(() => {
    if (step === 2 && !turnstileToken) {
      const timer = setTimeout(() => {
        setTurnstileTimedOut(true)
      }, 6000)
      return () => clearTimeout(timer)
    }
  }, [step, turnstileToken])

  // Route Picker UI State
  const routeDropdownRef = useRef<HTMLDivElement>(null)
  const [routePickerOpen, setRoutePickerOpen] = useState(false)
  const [routeCategoryFilter, setRouteCategoryFilter] = useState<'all' | 'intercity' | 'airport' | 'excursion'>('all')
  const [routeSearchQuery, setRouteSearchQuery] = useState('')

  useEffect(() => {
    let active = true
    supabase
      .from('destinations')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true })
      .then(
        ({ data, error }) => {
          if (!active) return
          if (error || !data) {
            console.warn('[BookingForm] DB routes load notice:', error)
            setDbError(true)
            return
          }
          const filtered = filterActiveDestinations(data as Destination[])
          setDbTrips(filtered)
        },
        (fetchErr: unknown) => {
          if (!active) return
          console.warn('[BookingForm] DB routes fetch notice:', fetchErr)
          setDbError(true)
        }
      )

    return () => {
      active = false
    }
  }, [])

  // Build unified trip cards strictly from DB rows
  const allTrips = useMemo<TripCard[]>(() => {
    if (!dbTrips) return propSelectedTrip ? [propSelectedTrip] : []
    const built = dbTrips.map(buildTripCard)
    if (propSelectedTrip && !built.some((t) => t.slug === propSelectedTrip.slug)) {
      return [propSelectedTrip, ...built]
    }
    return built
  }, [dbTrips, propSelectedTrip])

  const bookableTrips = useMemo(
    () => allTrips.filter((t) => t.isBookable),
    [allTrips]
  )

  // Initialize or update activeTrip
  useEffect(() => {
    if (propSelectedTrip) {
      setActiveTrip(propSelectedTrip)
      setPickup(propSelectedTrip.pickup)
      setDropoff(propSelectedTrip.dropoff)
      setStep(1)
    } else if (!activeTrip && bookableTrips.length > 0) {
      const first = bookableTrips[0]
      setActiveTrip(first)
      setPickup(first.pickup)
      setDropoff(first.dropoff)
    }
  }, [propSelectedTrip, bookableTrips])

  // Available vehicles for the active route
  const availVehicles = useMemo<VehicleType[]>(() => {
    if (!activeTrip?.pricing) return []
    return availableVehicles(activeTrip.pricing)
  }, [activeTrip])

  // Vehicle default and auto-switch when route changes
  useEffect(() => {
    if (availVehicles.length > 0 && !availVehicles.includes(vehicle)) {
      setVehicle(availVehicles[0])
    }
  }, [availVehicles, vehicle])

  // Trip type availability for selected vehicle
  const availTripTypes = useMemo(() => {
    if (!activeTrip?.pricing) return ['one-way']
    return availableTripTypes(activeTrip.pricing, vehicle)
  }, [activeTrip, vehicle])

  const hasRoundTrip = availTripTypes.includes('round-trip')

  // Force one-way if round-trip is not available for the active vehicle
  useEffect(() => {
    if (!hasRoundTrip && tripType === 'round-trip') {
      setTripType('one-way')
    }
  }, [hasRoundTrip, tripType])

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

  // Price Calculation from pricing helper
  const calculatedPrice = useMemo(() => {
    if (!activeTrip?.pricing) return 0
    return priceFor(activeTrip.pricing, vehicle, tripType, passengers) || 0
  }, [activeTrip, vehicle, tripType, passengers])
  const anchorPrice = getAnchorPriceUsd(calculatedPrice, activeTrip?.discountPercent)
  const discountBadgeLabel = getDiscountBadgeLabel(
    activeTrip?.discountPercent,
    activeTrip?.discountBadge,
    t('booking.discountBadgeDefault')
  )
  const vehicleCapacityExceeded =
    Boolean(activeTrip && !activeTrip.isPerPerson) &&
    passengers > VEHICLE_CAPACITY[vehicle]

  const minWhen = toLocalInput(new Date(Date.now() - 10 * 60 * 1000))

  function handleSelectRoute(tripId: string) {
    const found = allTrips.find((t) => t.id === tripId || t.slug === tripId)
    if (found) {
      setActiveTrip(found)
      setPickup(found.pickup)
      setDropoff(found.dropoff)
      const nextAvailVehicles = found.pricing ? availableVehicles(found.pricing) : []
      if (nextAvailVehicles.length > 0 && !nextAvailVehicles.includes(vehicle)) {
        setVehicle(nextAvailVehicles[0])
      }
      const nextAvailTripTypes = found.pricing
        ? availableTripTypes(found.pricing, nextAvailVehicles[0] || vehicle)
        : ['one-way']
      if (!nextAvailTripTypes.includes('round-trip')) {
        setTripType('one-way')
      }
      setRoutePickerOpen(false)
    }
  }

  function validateStep1(): string | null {
    if (!pickup.trim()) return t('booking.errPickup') || 'Please enter a pickup location.'
    if (!dropoff.trim()) return t('booking.errDropoff') || 'Please enter a dropoff destination.'
    if (!when) return t('booking.errWhen') || 'Please choose a pickup date and time.'
    if (new Date(when).getTime() < Date.now() - 30 * 60 * 1000) {
      return t('booking.errPast') || 'Pickup date and time cannot be in the past.'
    }
    if (passengers < APP_CONFIG.minPassengers || passengers > APP_CONFIG.maxPassengers) {
      return (t('booking.errPassengers') || 'Travelers must be between {min} and {max}.')
        .replace('{min}', String(APP_CONFIG.minPassengers))
        .replace('{max}', String(APP_CONFIG.maxPassengers))
    }
    if (vehicleCapacityExceeded) {
      return availVehicles.includes('hiace')
        ? t('booking.errCapacitySedanLuxury')
        : t('booking.capacityUnavailable')
    }
    if (bags < APP_CONFIG.minBags || bags > APP_CONFIG.maxBags) {
      return (t('booking.errBags') || 'Luggage bags must be between {min} and {max}.')
        .replace('{min}', String(APP_CONFIG.minBags))
        .replace('{max}', String(APP_CONFIG.maxBags))
    }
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

    // Synchronous submission lock to prevent mobile double-tap race conditions
    if (submittingRef.current) return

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
    const honeypotVal = String(f.get('website_url') || f.get('website') || '').trim()
    if (honeypotVal) {
      return // honeypot triggered
    }

    if (!activeTrip || !activeTrip.dbId) {
      setErr('This route is not available for online booking. Please contact us on WhatsApp.')
      return
    }

    const isFallback = !turnstileToken && (turnstileTimedOut || Boolean(turnstileError))
    if (!turnstileToken && !isFallback) {
      setErr(getLocalizedBookingError('turnstile_missing', lang))
      return
    }

    submittingRef.current = true
    setBusy(true)

    const elapsedMs = Date.now() - formMountedAtRef.current

    const bookingVehicle: VehicleType = activeTrip.isPerPerson
      ? passengers > VEHICLE_CAPACITY.sedan
        ? 'hiace'
        : 'sedan'
      : vehicle

    const params = {
      p_destination: activeTrip.dbId,
      p_pickup: pickup.trim(),
      p_dropoff: dropoff.trim(),
      p_pickup_at: new Date(when).toISOString(),
      p_passengers: passengers,
      p_bags: bags,
      p_name: guestName.trim(),
      p_phone: phone.trim(),
      p_email: guestEmail.trim() || null,
      p_notes: notes.trim() || null,
      p_vehicle_type: bookingVehicle,
      p_trip_type: activeTrip.isPerPerson ? 'one-way' : tripType,
    }

    let token: string | null = null

    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || ''
      const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || ''
      const session = (await supabase.auth.getSession()).data?.session
      const authHeader = session?.access_token
        ? `Bearer ${session.access_token}`
        : `Bearer ${supabaseAnonKey}`

      const payload = {
        ...params,
        submissionId: submissionIdRef.current,
        turnstileToken: turnstileToken || undefined,
        turnstileFallback: isFallback,
        honeypot: honeypotVal,
        elapsedMs,
      }

      const fetchPromise = fetch(`${supabaseUrl}/functions/v1/create-booking-secure`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': authHeader,
          'apikey': supabaseAnonKey,
        },
        body: JSON.stringify(payload),
      }).then(async (response) => {
        const json = await response.json().catch(() => null)
        if (!response.ok || !json?.ok) {
          throw new Error(json?.error || 'booking_failed')
        }
        return json.token as string
      })

      const timeoutPromise = new Promise<string>((_, reject) =>
        setTimeout(() => reject(new Error('timeout')), APP_CONFIG.bookingSubmitTimeoutMs)
      )

      token = await Promise.race([fetchPromise, timeoutPromise])
    } catch (submitEx: any) {
      submittingRef.current = false
      setBusy(false)
      turnstileRef.current?.reset()
      setTurnstileToken('')
      const errCode = submitEx?.message || 'booking_failed'
      if (errCode === 'capacity_exceeded') {
        return setErr(
          availVehicles.includes('hiace')
            ? t('booking.errCapacitySedanLuxury')
            : t('booking.capacityUnavailable')
        )
      }
      return setErr(getLocalizedBookingError(errCode, lang))
    }

    if (!token) {
      submittingRef.current = false
      setBusy(false)
      turnstileRef.current?.reset()
      setTurnstileToken('')
      return setErr(getLocalizedBookingError('booking_failed', lang))
    }

    // Driver notification is dispatched server-side in create-booking-secure.
    // Trigger client-side dispatch as a non-blocking background fallback.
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
      vehicleType: bookingVehicle,
      tripType: activeTrip.isPerPerson ? 'one-way' : tripType,
      priceUsd: calculatedPrice,
      notes: notes.trim() || null,
    }).catch((dispatchErr) => {
      console.warn('[BookingForm] Notification dispatch notice:', dispatchErr)
    })

    submittingRef.current = false
    setBusy(false)
    nav(`/trip/${token}`)
  }

  // If DB fetch failed, show unavailable notice per Spec S1 & S8
  if (dbError) {
    return (
      <div className="w-full max-w-full rounded-3xl bg-white p-8 sm:p-12 text-center shadow-xl border border-ink/10">
        <AlertCircle className="mx-auto h-12 w-12 text-amber-500 mb-3" />
        <h3 className="text-xl font-bold text-ink mb-2">
          {t('booking.pricesUnavailable')}
        </h3>
        <p className="text-xs text-muted mb-6 max-w-md mx-auto">
          {t('booking.pricesUnavailableDesc')}
        </p>
        <a
          href={`https://wa.me/${driverPhone}?text=${encodeURIComponent(
            t('whatsapp.general')
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-6 py-3 text-sm shadow-md transition-all"
        >
          <MessageCircle className="h-4 w-4 fill-white" />
          <span>{t('booking.chatWhatsApp')}</span>
        </a>
      </div>
    )
  }

  // Loading state if waiting for initial trip
  if (!activeTrip) {
    return (
      <div className="w-full max-w-full rounded-3xl bg-white p-12 text-center shadow-2xl border border-ink/10">
        <div className="h-8 w-44 bg-sand rounded mx-auto mb-4 animate-pulse" />
        <div className="h-12 w-3/4 bg-sand rounded mx-auto animate-pulse" />
      </div>
    )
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
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 gap-y-2 rounded-2xl bg-sand/70 p-4 border border-ink/10">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-nile text-white shadow sm:h-11 sm:w-11">
            <Car className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] uppercase font-bold tracking-wider text-nile">
              {t('booking.selectedRoute')}
            </p>
            <h4 className="line-clamp-2 font-black text-sm leading-snug text-ink sm:text-base">
              {getLocalizedTrip(activeTrip, lang).title}
            </h4>
          </div>
        </div>
        {onClearSelectedTrip && (
          <button
            type="button"
            onClick={() => {
              submissionIdRef.current =
                typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
                  ? crypto.randomUUID()
                  : 'sub_' + Math.random().toString(36).substring(2) + Date.now().toString(36)
              onClearSelectedTrip()
            }}
            className="min-h-[36px] shrink-0 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-muted hover:text-ink shadow-sm transition-colors"
          >
            {t('booking.changeRoute')}
          </button>
        )}
      </div>

      {/* Progress Steps Header */}
      <div className="mb-8 flex items-center justify-between gap-1.5 border-b border-ink/10 pb-4 sm:gap-2">
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
          <span
            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold min-[360px]:h-7 min-[360px]:w-7 sm:text-xs ${
              step === 1 ? 'bg-nile text-white shadow-sm' : 'bg-emerald-600 text-white'
            }`}
          >
            {step === 1 ? '1' : <Check className="h-3.5 w-3.5 min-[360px]:h-4 min-[360px]:w-4" />}
          </span>
          <span className={`whitespace-nowrap text-[9px] font-bold min-[360px]:text-[10px] sm:text-sm ${step === 1 ? 'text-ink' : 'text-muted'}`}>
            {t('booking.step1')}
          </span>
        </div>

        <div className="mx-0.5 h-0.5 min-w-[6px] flex-1 bg-ink/10 sm:mx-4" />

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
          <span
            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold min-[360px]:h-7 min-[360px]:w-7 sm:text-xs ${
              step === 2 ? 'bg-nile text-white shadow-sm' : 'bg-sand text-muted'
            }`}
          >
            2
          </span>
          <span className={`whitespace-nowrap text-[9px] font-bold min-[360px]:text-[10px] sm:text-sm ${step === 2 ? 'text-ink' : 'text-muted'}`}>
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
        {/* Invisible honeypot inputs for anti-bot protection */}
        <input type="text" name="website" className="hidden" tabIndex={-1} autoComplete="off" />
        <input
          type="text"
          name="website_url"
          className="sr-only hidden"
          aria-hidden="true"
          tabIndex={-1}
          autoComplete="off"
        />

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
                  {bookableTrips.length} Routes &amp; Excursions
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
                      ${activeTrip.fromPrice ?? 0} USD
                    </span>
                    <span className="block text-[10px] text-muted">
                      {activeTrip.isPerPerson ? '/ person' : 'From'}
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
                  <div className="-mx-1 flex flex-nowrap items-center gap-1.5 overflow-x-auto scroll-smooth px-1 pb-1 pr-3 no-scrollbar text-xs">
                    <button
                      type="button"
                      onClick={() => setRouteCategoryFilter('all')}
                      className={`min-h-[44px] px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all ${
                        routeCategoryFilter === 'all'
                          ? 'bg-nile text-white shadow-xs'
                          : 'bg-sand/60 text-ink/70 hover:bg-sand'
                      }`}
                    >
                      All ({bookableTrips.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setRouteCategoryFilter('intercity')}
                      className={`min-h-[44px] px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all flex items-center gap-1 ${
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
                      className={`min-h-[44px] px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all flex items-center gap-1 ${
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
                      className={`min-h-[44px] px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all flex items-center gap-1 ${
                        routeCategoryFilter === 'excursion'
                          ? 'bg-amber-600 text-white shadow-xs'
                          : 'bg-sand/60 text-ink/70 hover:bg-sand'
                      }`}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Excursions</span>
                    </button>
                  </div>

                  {/* Search Input Filter */}
                  <div className="relative">
                    <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted rtl:left-auto rtl:right-3" />
                    <input
                      type="text"
                      value={routeSearchQuery}
                      onChange={(e) => setRouteSearchQuery(e.target.value)}
                      placeholder="Search by city, airport, route name..."
                      className="w-full rounded-xl border border-ink/15 bg-sand/20 py-2 pl-9 pr-3 text-xs text-ink placeholder:text-muted/70 focus:outline-none focus:border-nile focus:bg-white rtl:pl-3 rtl:pr-9"
                    />
                  </div>

                  {/* Filtered Route Options List */}
                  <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1 text-xs">
                    {bookableTrips
                      .filter((st) => {
                        if (routeCategoryFilter !== 'all' && st.category !== routeCategoryFilter) {
                          return false
                        }
                        if (routeSearchQuery.trim()) {
                          const q = routeSearchQuery.toLowerCase()
                          return (
                            st.title.toLowerCase().includes(q) ||
                            st.pickup.toLowerCase().includes(q) ||
                            st.dropoff.toLowerCase().includes(q)
                          )
                        }
                        return true
                      })
                      .map((st) => {
                        const isSelected = activeTrip.id === st.id || activeTrip.slug === st.slug
                        return (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => handleSelectRoute(st.id)}
                            className={`w-full rounded-xl p-2.5 text-left transition-colors ${
                              isSelected
                                ? 'bg-nile/10 border border-nile/30 text-nile font-bold'
                                : 'hover:bg-sand/50 text-ink'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="line-clamp-2 min-w-0 flex-1 break-words font-bold leading-snug">
                                {getLocalizedTrip(st, lang).title}
                              </span>
                              <div className="flex shrink-0 items-center gap-1.5">
                                <span className="whitespace-nowrap text-xs font-black text-nile">
                                  ${st.fromPrice ?? 0} USD
                                </span>
                                {isSelected && <Check className="h-4 w-4 shrink-0 text-nile" />}
                              </div>
                            </div>
                            <div className="mt-1 flex items-center justify-between gap-2">
                              <p className="min-w-0 truncate text-[11px] text-muted">
                                {st.pickup} → {st.dropoff}
                              </p>
                              {st.badge && (
                                <span className="shrink-0 whitespace-nowrap rounded-full bg-sand px-2 py-0.5 text-[11px] font-semibold text-ink/70">
                                  {st.badge}
                                </span>
                              )}
                            </div>
                          </button>
                        )
                      })}
                  </div>
                </div>
              )}
            </div>

            {/* Vehicle Type Selection (ONLY available vehicles) */}
            {activeTrip.isPerPerson ? (
              <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="min-w-0 text-xs font-bold uppercase tracking-wider text-amber-900 font-extrabold">
                    Per-Person Excursion Rate
                  </span>
                  <span className="shrink-0 whitespace-nowrap text-sm font-black text-amber-950">${activeTrip.perPersonRate} USD / traveler</span>
                </div>
                <p className="text-xs text-amber-800 mt-1">
                  Rate includes all transfers, tickets &amp; service. Total: ${activeTrip.perPersonRate} × {passengers} traveler{passengers > 1 ? 's' : ''} = ${calculatedPrice} USD
                </p>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-2.5">
                  {t('booking.vehicleType')}
                </label>
                <div
                  className={`grid gap-3 ${
                    availVehicles.length === 1
                      ? 'grid-cols-1'
                      : availVehicles.length === 2
                      ? 'sm:grid-cols-2'
                      : 'sm:grid-cols-3'
                  }`}
                >
                  {/* Sedan Option */}
                  {availVehicles.includes('sedan') && activeTrip.pricing?.vehicles.sedan && (
                    <button
                      type="button"
                      disabled={passengers > VEHICLE_CAPACITY.sedan}
                      onClick={() => setVehicle('sedan')}
                      className={`flex flex-col items-start rounded-2xl p-3.5 border text-left transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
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
                          $
                          {tripType === 'round-trip' && activeTrip.pricing.vehicles.sedan.roundTrip
                            ? activeTrip.pricing.vehicles.sedan.roundTrip
                            : activeTrip.pricing.vehicles.sedan.oneWay}{' '}
                          USD
                        </span>
                      </div>
                      <p className="text-[11px] text-muted">{t('booking.vehSedanSub')}</p>
                    </button>
                  )}

                  {/* Luxury Car Option */}
                  {availVehicles.includes('luxury') && activeTrip.pricing?.vehicles.luxury && (
                    <button
                      type="button"
                      disabled={passengers > VEHICLE_CAPACITY.luxury}
                      onClick={() => setVehicle('luxury')}
                      className={`flex flex-col items-start rounded-2xl p-3.5 border text-left rtl:text-right transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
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
                          $
                          {tripType === 'round-trip' && activeTrip.pricing.vehicles.luxury.roundTrip
                            ? activeTrip.pricing.vehicles.luxury.roundTrip
                            : activeTrip.pricing.vehicles.luxury.oneWay}{' '}
                          USD
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-1.5 w-full">
                        <p className="text-[11px] text-muted">{t('booking.vehLuxurySub')}</p>
                        <span className="inline-flex items-center gap-1 rounded-full bg-nile/10 text-nile border border-nile/20 px-2 py-0.5 text-[10px] font-bold shrink-0">
                          <Wifi className="h-3 w-3 text-nile" />
                          <span>{t('fleet.freeWifi')}</span>
                        </span>
                      </div>
                    </button>
                  )}

                  {/* HiAce Van Option */}
                  {availVehicles.includes('hiace') && activeTrip.pricing?.vehicles.hiace && (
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
                          $
                          {tripType === 'round-trip' && activeTrip.pricing.vehicles.hiace.roundTrip
                            ? activeTrip.pricing.vehicles.hiace.roundTrip
                            : activeTrip.pricing.vehicles.hiace.oneWay}{' '}
                          USD
                        </span>
                      </div>
                      <p className="text-[11px] text-muted">{t('booking.vehHiAceSub')}</p>
                    </button>
                  )}
                </div>
                {vehicleCapacityExceeded && (
                  <div
                    role="alert"
                    className="mt-3 flex flex-col gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-amber-950 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-start gap-2">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                      <p className="text-xs font-semibold leading-relaxed">
                        {availVehicles.includes('hiace')
                          ? t('booking.capacityWarning')
                          : t('booking.capacityUnavailable')}
                      </p>
                    </div>
                    {availVehicles.includes('hiace') && (
                      <button
                        type="button"
                        onClick={() => {
                          setVehicle('hiace')
                          setErr('')
                        }}
                        className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-nile px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-ink focus:outline-none focus:ring-2 focus:ring-nile/30"
                      >
                        <Car className="h-3.5 w-3.5" />
                        {t('booking.switchToHiace')}
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Trip Type (One-Way vs Round-Trip, only if vehicle offers round-trip) */}
            {hasRoundTrip && !activeTrip.isPerPerson && (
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
            )}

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

            {/* Price Summary Box */}
            <div className="rounded-2xl bg-sand/60 p-4 border border-ink/10">
              {activeTrip.category === 'airport' && (
                <div className="flex items-center gap-2 text-xs font-bold text-amber-800 mb-2">
                  <ShieldCheck className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                  <span>{t('booking.meetAndGreetNotice')}</span>
                </div>
              )}
              <div
                className={`flex items-center justify-between gap-4 ${
                  activeTrip.category === 'airport' ? 'border-t border-ink/10 pt-2.5' : ''
                }`}
              >
                <div className="min-w-0">
                  <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-muted block">
                    {t('booking.estPrice')}
                  </span>
                  <p className="text-[10px] sm:text-[11px] text-muted/90 leading-tight mt-0.5">
                    {t('booking.ratesNotice')}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end text-right" dir="ltr">
                  {discountBadgeLabel && (
                    <span className="mb-1 inline-block whitespace-nowrap rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-black text-amber-950">
                      {discountBadgeLabel}
                    </span>
                  )}
                  <div className="flex flex-nowrap items-baseline justify-end gap-x-1.5 whitespace-nowrap">
                    {anchorPrice != null && (
                      <del className="text-xs font-semibold text-muted">${anchorPrice}</del>
                    )}
                    <span className="text-xl font-black text-ink sm:text-2xl">${calculatedPrice}</span>
                    <span className="text-xs font-bold text-muted">USD</span>
                  </div>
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
                  {activeTrip.title} (
                  {activeTrip.isPerPerson
                    ? 'PER-PERSON'
                    : `${vehicle.toUpperCase()} · ${tripType.toUpperCase()}`}
                  )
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

            {/* Cloudflare Turnstile anti-abuse widget with graceful fallback */}
            <TurnstileWidget
              ref={turnstileRef}
              lang={lang}
              onVerify={(tok) => {
                setTurnstileToken(tok)
                setTurnstileError('')
                setTurnstileTimedOut(false)
              }}
              onError={(errCode) => {
                setTurnstileToken('')
                setTurnstileTimedOut(true)
                // When fallback is enabled, do not display blocking error to the traveler
                setTurnstileError('')
                console.warn('[BookingForm] Turnstile widget error, fallback activated:', errCode)
              }}
              onExpire={() => {
                setTurnstileToken('')
              }}
            />
            {turnstileError && (
              <p className="text-center text-xs font-semibold text-red-600 mb-2">
                {turnstileError}
              </p>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col-reverse sm:flex-row items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="w-full sm:w-auto flex items-center justify-center gap-1.5 rounded-2xl border border-ink/20 px-5 py-3.5 text-xs font-bold text-ink hover:bg-sand transition-colors"
              >
                <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
                <span>{t('booking.back')}</span>
              </button>

              <button
                type="submit"
                disabled={busy}
                className="w-full sm:flex-1 flex items-center justify-center gap-2 rounded-2xl bg-nile p-4 text-sm font-bold text-white shadow-xl hover:bg-ink transition-all disabled:opacity-50"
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

            {/* One-line consent note per Spec S4.1 */}
            <p className="pt-2 text-center text-[11px] text-muted">
              {lang === 'ar' ? (
                <>
                  بإرسال هذا الطلب، فإنك توافق على{' '}
                  <Link to={`/${lang}/terms`} className="text-nile font-bold hover:underline">
                    شروط الخدمة
                  </Link>{' '}
                  و{' '}
                  <Link to={`/${lang}/privacy`} className="text-nile font-bold hover:underline">
                    سياسة الخصوصية
                  </Link>
                  .
                </>
              ) : (
                <>
                  By submitting, you agree to our{' '}
                  <Link to={`/${lang}/terms`} className="text-nile font-bold hover:underline">
                    Terms of Service
                  </Link>{' '}
                  and{' '}
                  <Link to={`/${lang}/privacy`} className="text-nile font-bold hover:underline">
                    Privacy Policy
                  </Link>
                  .
                </>
              )}
            </p>
          </div>
        )}
      </form>
    </div>
  )
}
