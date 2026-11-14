import { FormEvent, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase, Destination } from '../lib/supabase'
import { TripCard } from '../data/trips'
import { useCurrency } from '../context/CurrencyContext'
import { formatPrice } from '../lib/currency'
import DestinationSelect from './DestinationSelect'
import {
  Check,
  ShieldAlert,
  Sparkles,
  X,
  Users,
  Luggage,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react'

interface BookingFormProps {
  destinations: Destination[]
  selectedTrip?: TripCard | null
  onClearSelectedTrip?: () => void
}

function toLocalInput(date: Date) {
  const tz = date.getTimezoneOffset()
  return new Date(date.getTime() - tz * 60000).toISOString().slice(0, 16)
}

export default function BookingForm({
  destinations,
  selectedTrip,
  onClearSelectedTrip,
}: BookingFormProps) {
  const nav = useNavigate()
  const { format, currency, rates } = useCurrency()
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [user, setUser] = useState<any>(null)
  const [step, setStep] = useState<1 | 2>(1)

  const [destinationId, setDestinationId] = useState<string>('')
  const [pickup, setPickup] = useState<string>('Luxor')
  const [dropoff, setDropoff] = useState<string>('')
  const [when, setWhen] = useState<string>('')
  const [guestName, setGuestName] = useState<string>('')
  const [guestEmail, setGuestEmail] = useState<string>('')
  const [phone, setPhone] = useState<string>('')
  const [notes, setNotes] = useState<string>('')
  const [passengers, setPassengers] = useState(2)
  const [bags, setBags] = useState(0)

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user: u } }) => {
      if (u) {
        setUser(u)
        setGuestEmail((prev) => prev || u.email || '')
        if (u.user_metadata?.full_name) {
          setGuestName((prev) => prev || u.user_metadata.full_name)
        }
      }
    })
  }, [])

  // Sync with selected trip from cards if clicked
  useEffect(() => {
    if (selectedTrip) {
      setPickup(selectedTrip.pickup)
      setDropoff(selectedTrip.dropoff)
      setStep(1)
      const matched = destinations.find(
        (d) => d.slug === selectedTrip.slug || d.name.toLowerCase().includes(selectedTrip.slug.toLowerCase())
      )
      if (matched) {
        setDestinationId(matched.id)
      } else {
        setDestinationId('')
      }
    }
  }, [selectedTrip, destinations])

  const currentDest = destinations.find((d) => d.id === destinationId)
  const estEgp = currentDest?.est_price_egp ?? selectedTrip?.est_price_egp ?? null
  const minWhen = toLocalInput(new Date(Date.now() + 3 * 60 * 60 * 1000))

  function validateStep1(): string | null {
    if (!pickup.trim()) return 'Please enter a pickup location.'
    if (!dropoff.trim()) return 'Please enter a dropoff destination.'
    if (!when) return 'Please choose a pickup date and time.'
    if (new Date(when).getTime() < Date.now() + 3 * 60 * 60 * 1000)
      return 'Pickup must be at least 3 hours from now.'
    if (passengers < 1 || passengers > 6) return 'Travelers must be between 1 and 6.'
    if (bags < 0 || bags > 10) return 'Luggage bags must be between 0 and 10.'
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

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setErr('')

    const step1Problem = validateStep1()
    if (step1Problem) {
      setErr(step1Problem)
      setStep(1)
      return
    }
    if (!guestName.trim()) {
      setErr('Please enter the lead traveler name.')
      return
    }
    if (phone.replace(/\D/g, '').length < 6) {
      setErr('Please enter a valid WhatsApp or phone number.')
      return
    }

    const f = new FormData(e.currentTarget)
    if (f.get('website')) return // honeypot: bots fill this hidden field

    setBusy(true)

    const notesVal = notes.trim() || null
    const emailVal = guestEmail.trim() || null

    const params: any = {
      p_destination: destinationId || null,
      p_pickup: pickup,
      p_dropoff: dropoff,
      p_pickup_at: new Date(when).toISOString(),
      p_passengers: passengers,
      p_bags: bags,
      p_name: guestName.trim(),
      p_phone: phone.trim(),
      p_email: emailVal,
      p_notes: notesVal,
    }

    let { data, error } = await supabase.rpc('create_booking', params)

    setBusy(false)
    if (error) return setErr(error.message)

    const token = data as string
    void supabase.functions.invoke('booking-notify', { body: { token } }).catch(() => {})

    nav(`/trip/${token}`)
  }

  return (
    <div className="box-border w-full max-w-full overflow-x-hidden rounded-3xl bg-white p-4 sm:p-8 shadow-xl border border-ink/10">
      {/* Selected Route Banner */}
      {selectedTrip && (
        <div className="mb-6 flex min-w-0 items-center justify-between gap-3 rounded-2xl bg-sand/70 p-4 border border-ink/10">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-nile text-white">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs uppercase font-bold text-nile">Selected Route</p>
              <h4 className="truncate font-bold text-ink">{selectedTrip.title}</h4>
            </div>
          </div>
          {onClearSelectedTrip && (
            <button
              type="button"
              onClick={onClearSelectedTrip}
              className="shrink-0 rounded-full p-1.5 text-muted hover:bg-white hover:text-ink transition-colors"
              title="Clear selected route"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      )}

      <form onSubmit={submit} className="w-full min-w-0 max-w-full">
        {/* Step progress */}
        <div className="mb-6">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className={step === 1 ? 'text-nile' : 'text-muted'}>1. Trip details</span>
            <span className={step === 2 ? 'text-nile' : 'text-muted'}>2. Your contact</span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-sand">
            <div
              className={`h-full rounded-full bg-nile transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                step === 1 ? 'w-1/2' : 'w-full'
              }`}
            />
          </div>
        </div>

        {/* Error message */}
        {err && (
          <div
            role="alert"
            className="mb-5 flex items-center gap-2 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-700 border border-red-200"
          >
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>{err}</span>
          </div>
        )}

        {step === 1 ? (
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5 sm:grid-cols-2">
            {/* Destination selector */}
            <div className="min-w-0 sm:col-span-2">
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">
                Destination / Tour Package
              </label>
              <DestinationSelect
                destinations={destinations}
                value={destinationId}
                onChange={setDestinationId}
              />
            </div>

            {/* Pickup Location */}
            <div className="min-w-0">
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">
                Pickup Location
              </label>
              <input
                name="pickup"
                required
                value={pickup}
                onChange={(e) => setPickup(e.target.value)}
                placeholder="e.g. Steigenberger Hotel, Luxor Airport"
                className="field"
              />
            </div>

            {/* Dropoff Location */}
            <div className="min-w-0">
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">
                Dropoff Destination
              </label>
              <input
                name="dropoff"
                required
                value={dropoff}
                onChange={(e) => setDropoff(e.target.value)}
                placeholder="e.g. Valley of the Kings, Aswan Hotel"
                className="field"
              />
            </div>

            {/* Pickup Time */}
            <div className="min-w-0 sm:col-span-2">
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">
                Pickup Date &amp; Time
              </label>
              <input
                name="when"
                type="datetime-local"
                required
                min={minWhen}
                value={when}
                onChange={(e) => setWhen(e.target.value)}
                className="field field-datetime box-border h-[52px] w-full min-w-0 max-w-full appearance-none"
              />
            </div>

            {/* Passengers */}
            <div className="min-w-0">
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted">
                <Users className="h-4 w-4 text-nile" />
                <span>Travelers (Passengers)</span>
              </label>
              <input
                name="passengers"
                type="number"
                min={1}
                max={6}
                required
                value={passengers}
                onChange={(e) => setPassengers(Number(e.target.value))}
                className="field font-bold text-center text-lg"
              />
            </div>

            {/* Luggage */}
            <div className="min-w-0">
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted">
                <Luggage className="h-4 w-4 text-nile" />
                <span>Luggage Bags</span>
              </label>
              <input
                name="bags"
                type="number"
                min={0}
                max={10}
                value={bags}
                onChange={(e) => setBags(Number(e.target.value))}
                className="field font-bold text-center text-lg"
              />
            </div>

            {/* Price highlight */}
            <div className="box-border flex min-w-0 w-full max-w-full flex-col justify-between gap-3 rounded-2xl border border-ink/10 bg-sand/50 p-4 sm:col-span-2 sm:flex-row sm:items-center">
              <div className="min-w-0">
                <span className="text-xs font-bold uppercase text-muted block">Estimated Cash Price</span>
                {estEgp ? (
                  <>
                    <span className="mt-0.5 block whitespace-nowrap text-[2rem] font-black leading-tight text-ink sm:text-4xl">
                      {format(estEgp)}
                    </span>
                    {currency !== 'EGP' && rates && (
                      <span className="mt-0.5 block whitespace-nowrap text-sm font-semibold text-muted">
                        {formatPrice(estEgp, 'EGP')}
                      </span>
                    )}
                    <p className="mt-2 text-sm text-muted">
                      Rates update daily. You pay Mostafa in cash in EGP at drop-off.
                    </p>
                  </>
                ) : (
                  <>
                    <span className="mt-0.5 block text-base font-bold text-ink">
                      Custom route — Mostafa will quote directly
                    </span>
                    <p className="mt-2 text-sm text-muted">
                      You pay Mostafa in cash in EGP at drop-off.
                    </p>
                  </>
                )}
              </div>
              <div className="box-border flex min-w-0 max-w-full shrink-0 items-center justify-center gap-1.5 rounded-full bg-emerald-100/80 px-3 py-1.5 text-xs font-bold text-emerald-800">
                <Check className="h-4 w-4 shrink-0 text-emerald-700" />
                <span className="min-w-0">No Card Needed · Zero Deposit</span>
              </div>
            </div>

            <button
              type="button"
              onClick={goNext}
              className="pill-nile box-border inline-flex w-full min-w-0 max-w-full items-center justify-center gap-2 text-base font-bold shadow-lg transition-all hover:shadow-xl sm:col-span-2"
            >
              <span>Continue</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5">
            {/* Trip summary */}
            <div className="min-w-0 rounded-2xl bg-sand/50 p-4 border border-ink/10 text-sm space-y-2">
              <div className="flex min-w-0 items-start justify-between gap-3">
                <span className="shrink-0 text-muted">Route</span>
                <span className="min-w-0 break-words text-right font-bold text-ink">
                  {pickup} → {dropoff}
                </span>
              </div>
              <div className="flex min-w-0 items-start justify-between gap-3">
                <span className="shrink-0 text-muted">Pickup</span>
                <span className="min-w-0 break-words text-right font-bold text-ink">
                  {when
                    ? new Date(when).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
                    : '—'}
                </span>
              </div>
              <div className="flex min-w-0 items-center justify-between gap-3">
                <span className="shrink-0 text-muted">Travelers</span>
                <span className="min-w-0 break-words text-right font-bold text-ink">
                  {passengers} guests · {bags} bags
                </span>
              </div>
              <div className="flex min-w-0 items-center justify-between gap-3 border-t border-ink/10 pt-2">
                <span className="shrink-0 text-muted">Estimated cash price</span>
                <span className="min-w-0 whitespace-nowrap text-right font-black text-ink">
                  {estEgp ? format(estEgp) : 'Quote on request'}
                </span>
              </div>
              {estEgp && (
                <p className="text-xs text-muted">
                  Rates update daily. You pay Mostafa in cash in EGP at drop-off.
                </p>
              )}
            </div>

            {/* Contact info */}
            <div className="min-w-0">
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">
                Full Name (or lead traveler)
              </label>
              <input
                name="name"
                required
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="e.g. Sarah Jenkins"
                className="field"
              />
            </div>

            <div className="min-w-0">
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">
                WhatsApp or Phone Number
              </label>
              <input
                name="phone"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. +44 7123 456789 (include country code)"
                className="field"
              />
            </div>

            <div className="min-w-0">
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">
                Email (Optional, for backup confirmation)
              </label>
              <input
                name="email"
                type="email"
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
                placeholder="sarah@example.com"
                className="field"
              />
            </div>

            <div className="min-w-0">
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">
                Special Requests / Flight Number / Notes
              </label>
              <textarea
                name="notes"
                rows={2}
                maxLength={1000}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Flight number for airport pickup, child seat needed, specific temple stops, etc."
                className="field"
              />
            </div>

            {/* Honeypot field for bot protection */}
            <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

            <div className="flex min-w-0 flex-col items-stretch gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => {
                  setErr('')
                  setStep(1)
                }}
                className="pill-white box-border inline-flex w-full min-w-0 max-w-full items-center justify-center gap-2 border border-ink/15 text-sm font-bold sm:w-auto"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back</span>
              </button>
              <button
                disabled={busy}
                className="pill-nile box-border inline-flex w-full min-w-0 max-w-full flex-1 items-center justify-center gap-2 text-base font-bold shadow-lg transition-all hover:shadow-xl"
              >
                {busy ? (
                  'Submitting request to Mostafa…'
                ) : (
                  <>
                    <span>Send Booking Request</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        <p className="mt-4 text-center text-xs text-muted">
          Your request is recorded. Captain Mostafa will confirm your trip shortly.
        </p>
      </form>
    </div>
  )
}
