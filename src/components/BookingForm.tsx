import { FormEvent, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase, Destination } from '../lib/supabase'
import { TripCard } from '../data/trips'
import { useCurrency } from '../context/CurrencyContext'
import { useI18n } from '../context/I18nContext'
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
  Minus,
  Plus,
  UserCheck,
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
  const { t, isRtl } = useI18n()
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
        if (u.user_metadata?.phone) {
          setPhone((prev) => prev || u.user_metadata.phone)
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
      {/* Signed-in traveler friendly banner (Image 1 fix) */}
      {user && (
        <div className="mb-5 flex items-center gap-2.5 rounded-2xl bg-emerald-50 px-4 py-3 text-xs sm:text-sm font-medium text-emerald-900 border border-emerald-200">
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
      {selectedTrip && (
        <div className="mb-6 flex min-w-0 items-center justify-between gap-3 rounded-2xl bg-sand/70 p-4 border border-ink/10">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-nile text-white">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs uppercase font-bold text-nile">{t('booking.selectedRoute')}</p>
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
            <span className={step === 1 ? 'text-nile' : 'text-muted'}>{t('booking.step1')}</span>
            <span className={step === 2 ? 'text-nile' : 'text-muted'}>{t('booking.step2')}</span>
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
                {t('booking.destination')}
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
                {t('booking.pickup')}
              </label>
              <input
                name="pickup"
                required
                value={pickup}
                onChange={(e) => setPickup(e.target.value)}
                placeholder={t('booking.pickupPlaceholder')}
                className="field"
              />
            </div>

            {/* Dropoff Location */}
            <div className="min-w-0">
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">
                {t('booking.dropoff')}
              </label>
              <input
                name="dropoff"
                required
                value={dropoff}
                onChange={(e) => setDropoff(e.target.value)}
                placeholder={t('booking.dropoffPlaceholder')}
                className="field"
              />
            </div>

            {/* Pickup Time */}
            <div className="min-w-0 sm:col-span-2">
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">
                {t('booking.when')}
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

            {/* Travelers & Luggage Counter Controls (Image 2 Fix: Eliminates icon & number overlap) */}
            <div className="min-w-0 sm:col-span-2">
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-muted">
                {t('booking.travelersGroup')}
              </label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {/* Passengers Counter */}
                <div className="box-border flex items-center justify-between rounded-2xl border border-ink/15 bg-white p-3.5 shadow-xs transition-colors hover:border-nile/40">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sand text-nile">
                      <Users className="h-5 w-5" />
                    </div>
                    <div>
                      <span className="block text-[11px] font-bold uppercase tracking-wider text-muted">
                        {t('booking.passengers')}
                      </span>
                      <span className="text-sm font-extrabold text-ink">
                        {passengers} {t('booking.guests')}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPassengers((p) => Math.max(1, p - 1))}
                      disabled={passengers <= 1}
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-ink/15 bg-sand font-bold text-ink transition-all hover:bg-ink hover:text-white disabled:opacity-30 disabled:pointer-events-none active:scale-95"
                      aria-label="Decrease passengers"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-6 text-center text-base font-black text-ink">{passengers}</span>
                    <button
                      type="button"
                      onClick={() => setPassengers((p) => Math.min(6, p + 1))}
                      disabled={passengers >= 6}
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-ink/15 bg-sand font-bold text-ink transition-all hover:bg-ink hover:text-white disabled:opacity-30 disabled:pointer-events-none active:scale-95"
                      aria-label="Increase passengers"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Luggage Counter */}
                <div className="box-border flex items-center justify-between rounded-2xl border border-ink/15 bg-white p-3.5 shadow-xs transition-colors hover:border-nile/40">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sand text-nile">
                      <Luggage className="h-5 w-5" />
                    </div>
                    <div>
                      <span className="block text-[11px] font-bold uppercase tracking-wider text-muted">
                        {t('booking.bags')}
                      </span>
                      <span className="text-sm font-extrabold text-ink">
                        {bags} {t('booking.bagsLabel')}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setBags((b) => Math.max(0, b - 1))}
                      disabled={bags <= 0}
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-ink/15 bg-sand font-bold text-ink transition-all hover:bg-ink hover:text-white disabled:opacity-30 disabled:pointer-events-none active:scale-95"
                      aria-label="Decrease luggage"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-6 text-center text-base font-black text-ink">{bags}</span>
                    <button
                      type="button"
                      onClick={() => setBags((b) => Math.min(10, b + 1))}
                      disabled={bags >= 10}
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-ink/15 bg-sand font-bold text-ink transition-all hover:bg-ink hover:text-white disabled:opacity-30 disabled:pointer-events-none active:scale-95"
                      aria-label="Increase luggage"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Price highlight */}
            <div className="box-border flex min-w-0 w-full max-w-full flex-col justify-between gap-3 rounded-2xl border border-ink/10 bg-sand/50 p-4 sm:col-span-2 sm:flex-row sm:items-center">
              <div className="min-w-0">
                <span className="text-xs font-bold uppercase text-muted block">{t('booking.estPrice')}</span>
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
                      {t('booking.ratesNotice')}
                    </p>
                  </>
                ) : (
                  <>
                    <span className="mt-0.5 block text-base font-bold text-ink">
                      {t('booking.customRoute')}
                    </span>
                    <p className="mt-2 text-sm text-muted">
                      {t('booking.ratesNotice')}
                    </p>
                  </>
                )}
              </div>
              <div className="box-border flex min-w-0 max-w-full shrink-0 items-center justify-center gap-1.5 rounded-full bg-emerald-100/80 px-3 py-1.5 text-xs font-bold text-emerald-800">
                <Check className="h-4 w-4 shrink-0 text-emerald-700" />
                <span className="min-w-0">{t('booking.noCard')}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={goNext}
              className="pill-nile box-border inline-flex w-full min-w-0 max-w-full items-center justify-center gap-2 text-base font-bold shadow-lg transition-all hover:shadow-xl sm:col-span-2"
            >
              <span>{t('booking.continue')}</span>
              <ArrowRight className="h-4 w-4 rtl:rotate-180" />
            </button>
          </div>
        ) : (
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5">
            {/* Trip summary */}
            <div className="min-w-0 rounded-2xl bg-sand/50 p-4 border border-ink/10 text-sm space-y-2">
              <div className="flex min-w-0 items-start justify-between gap-3">
                <span className="shrink-0 text-muted">{t('booking.route')}</span>
                <span className="min-w-0 break-words text-right font-bold text-ink">
                  {pickup} → {dropoff}
                </span>
              </div>
              <div className="flex min-w-0 items-start justify-between gap-3">
                <span className="shrink-0 text-muted">{t('booking.when')}</span>
                <span className="min-w-0 break-words text-right font-bold text-ink">
                  {when
                    ? new Date(when).toLocaleString(isRtl ? 'ar-EG' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' })
                    : '—'}
                </span>
              </div>
              <div className="flex min-w-0 items-center justify-between gap-3">
                <span className="shrink-0 text-muted">{t('booking.passengers')}</span>
                <span className="min-w-0 break-words text-right font-bold text-ink">
                  {passengers} {t('booking.guests')} · {bags} {t('booking.bagsLabel')}
                </span>
              </div>
              <div className="flex min-w-0 items-center justify-between gap-3 border-t border-ink/10 pt-2">
                <span className="shrink-0 text-muted">{t('booking.estPrice')}</span>
                <span className="min-w-0 whitespace-nowrap text-right font-black text-ink">
                  {estEgp ? format(estEgp) : t('booking.quoteOnRequest')}
                </span>
              </div>
              {estEgp && (
                <p className="text-xs text-muted">
                  {t('booking.ratesNotice')}
                </p>
              )}
            </div>

            {/* Contact info */}
            <div className="min-w-0">
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">
                {t('booking.name')}
              </label>
              <input
                name="name"
                required
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder={t('booking.namePlaceholder')}
                className="field"
              />
            </div>

            <div className="min-w-0">
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">
                {t('booking.phone')}
              </label>
              <input
                name="phone"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={t('booking.phonePlaceholder')}
                className="field"
              />
            </div>

            <div className="min-w-0">
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">
                {t('booking.email')}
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
                {t('booking.notes')}
              </label>
              <textarea
                name="notes"
                rows={2}
                maxLength={1000}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t('booking.notesPlaceholder')}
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
                <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
                <span>{t('booking.back')}</span>
              </button>
              <button
                disabled={busy}
                className="pill-nile box-border inline-flex w-full min-w-0 max-w-full flex-1 items-center justify-center gap-2 text-base font-bold shadow-lg transition-all hover:shadow-xl"
              >
                {busy ? (
                  t('booking.submitting')
                ) : (
                  <>
                    <span>{t('booking.sendRequest')}</span>
                    <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        <p className="mt-4 text-center text-xs text-muted">
          {t('booking.recordedNotice')}
        </p>
      </form>
    </div>
  )
}
