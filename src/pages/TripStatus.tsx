import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase, resolveDriverPhone } from '../lib/supabase'
import { useCurrency } from '../context/CurrencyContext'
import { useI18n } from '../context/I18nContext'
import { formatPrice } from '../lib/currency'
import {
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  MessageCircle,
  Copy,
  Check,
  Calendar,
  MapPin,
  Car,
  CreditCard,
  ShieldCheck,
} from 'lucide-react'

const getStatusConfig = (tr: (k: string) => string) => ({
  pending: {
    title: tr('status.pendingTitle'),
    desc: tr('status.pendingDesc'),
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-300',
    icon: Clock,
  },
  approved: {
    title: tr('status.approvedTitle'),
    desc: tr('status.approvedDesc'),
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    icon: CheckCircle2,
  },
  rejected: {
    title: tr('status.rejectedTitle'),
    desc: tr('status.rejectedDesc'),
    badgeClass: 'bg-red-100 text-red-800 border-red-300',
    icon: XCircle,
  },
  cancelled: {
    title: tr('status.cancelledTitle'),
    desc: tr('status.cancelledDesc'),
    badgeClass: 'bg-gray-100 text-gray-700 border-gray-300',
    icon: AlertTriangle,
  },
})

export default function TripStatus() {
  const { token } = useParams()
  const { format, currency, rates } = useCurrency()
  const { t: tr } = useI18n()
  const [t, setT] = useState<any>(null)
  const [loaded, setLoaded] = useState(false)
  const [driverPhone, setDriverPhone] = useState(() => resolveDriverPhone())
  const [copied, setCopied] = useState(false)
  const [cancelling, setCancelling] = useState(false)

  const load = () =>
    supabase
      .rpc('get_booking_by_token', { p_token: token })
      .then((r) => {
        setT(r.data?.[0] ?? null)
        setLoaded(true)
      })

  useEffect(() => {
    if (!token) return
    load()

    // Subscribe to realtime changes on the bookings table so we get
    // instant updates when Mostafa approves/rejects — no polling needed.
    const ch = supabase
      .channel(`trip-status-${token}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'bookings' }, load)
      .subscribe()

    return () => { supabase.removeChannel(ch) }
  }, [token])

  useEffect(() => {
    let active = true
    supabase
      .from('driver_profile')
      .select('phone')
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        if (active) setDriverPhone(resolveDriverPhone(data?.phone))
      })
    return () => { active = false }
  }, [])

  const copyTripLink = () => {
    navigator.clipboard.writeText(window.location.href)
    setCopied(true)
    setTimeout(() => setCopied(false), 2500)
  }

  const cancelTrip = async () => {
    if (t?.pickup_at && new Date(t.pickup_at).getTime() <= Date.now() + 3 * 3600 * 1000) {
      alert(
        'Trips cannot be cancelled online within 3 hours of scheduled pickup. Please message Captain Mostafa directly on WhatsApp.'
      )
      return
    }
    if (!window.confirm(tr('status.confirmCancelPrompt'))) return
    setCancelling(true)
    const { error } = await supabase.rpc('cancel_booking', { p_token: token })
    setCancelling(false)
    if (error) {
      alert(error.message)
    } else {
      if (token) {
        supabase.functions.invoke('booking-cancel-notify', { body: { token } }).catch(() => {})
      }
      load()
    }
  }

  if (!loaded) {
    return (
      <main className="min-h-screen px-6 pt-36 pb-24 text-center">
        <div className="mx-auto max-w-md animate-pulse">
          <div className="h-6 w-32 bg-sand rounded mx-auto mb-4" />
          <div className="h-10 w-64 bg-sand rounded mx-auto mb-6" />
          <div className="h-40 bg-sand rounded-3xl" />
        </div>
      </main>
    )
  }

  if (!t) {
    return (
      <main className="min-h-screen px-6 pt-36 pb-24 text-center">
        <div className="mx-auto max-w-lg rounded-3xl bg-white p-10 shadow-lg border border-ink/10">
          <AlertTriangle className="mx-auto h-12 w-12 text-amber-500 mb-4" />
          <h1 className="text-2xl font-black text-ink">{tr('status.notFoundTitle')}</h1>
          <p className="mt-2 text-sm text-muted">
            {tr('status.notFoundDesc')}
          </p>
          <Link to="/" className="pill-nile mt-6 inline-block text-xs">
            {tr('status.backHome')}
          </Link>
        </div>
      </main>
    )
  }

  const statusConfigs = getStatusConfig(tr)
  const statusKey = (t.status in statusConfigs ? t.status : 'pending') as keyof typeof statusConfigs
  const currentConfig = statusConfigs[statusKey]
  const StatusIcon = currentConfig.icon

  const confirmedPrice =
    t.final_price_egp != null && Number(t.final_price_egp) > 0 ? Number(t.final_price_egp) : null
  const estimatedPrice =
    t.price_usd != null && Number(t.price_usd) > 0
      ? Number(t.price_usd)
      : t.est_price_egp != null && Number(t.est_price_egp) > 0
      ? Number(t.est_price_egp)
      : null

  const displayPrice = confirmedPrice ?? estimatedPrice
  const priceLabel = confirmedPrice
    ? tr('status.confirmedCashPrice')
    : estimatedPrice
    ? tr('status.estimatedCashPrice')
    : tr('status.toBeConfirmed')

  const guestOwnNotes = t.notes
    ? t.notes.replace(/^\[.*?\]\s*(•\s*Guest notes:\s*)?/i, '').trim()
    : null

  const whatsappUrl = driverPhone
    ? `https://wa.me/${driverPhone}?text=${encodeURIComponent(
        `Hello Submarina Trips! Inquiring about my booking (${t.pickup_location} to ${t.dropoff_location}) under the name ${t.guest_name || 'Traveler'}.`
      )}`
    : null

  return (
    <main className="min-h-screen bg-sand/30 px-4 pt-32 pb-24 sm:px-6 overflow-x-hidden">
      <div className="mx-auto max-w-2xl">
        {/* Status Card */}
        <div className="overflow-hidden rounded-3xl bg-white p-5 sm:p-10 shadow-xl border border-ink/10">
          {/* Top Bar with Badge */}
          <div className="flex items-center justify-between pb-6 border-b border-ink/10">
            <div className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold uppercase tracking-wider border ${currentConfig.badgeClass}`}>
              <StatusIcon className="h-3.5 w-3.5" />
              <span>{t.status}</span>
            </div>
            <span className="text-xs font-bold text-nile">Submarina Trips</span>
          </div>

          {/* Heading */}
          <div className="mt-6">
            <h1 className="text-3xl sm:text-4xl font-black text-ink leading-tight">
              {currentConfig.title}
            </h1>
            <p className="mt-2 text-sm text-muted leading-relaxed">
              {currentConfig.desc}
            </p>
          </div>

          {/* Note from Dispatch if present */}
          {t.driver_note && (
            <div className="mt-6 rounded-2xl bg-sand/80 p-5 border border-ink/10">
              <span className="text-xs font-bold uppercase tracking-wider text-nile block mb-1">
                {tr('status.dispatchMessage')}
              </span>
              <p className="text-sm font-medium text-ink italic">"{t.driver_note}"</p>
            </div>
          )}

          {/* Trip Details List */}
          <div className="mt-8 rounded-2xl bg-sand/30 p-4 sm:p-5 border border-ink/10 divide-y divide-ink/10">
            <div className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
              <span className="flex items-center gap-1.5 text-sm text-muted">
                <MapPin className="h-4 w-4 shrink-0 text-nile" /> {tr('status.pickup')}
              </span>
              <span className="min-w-0 break-words text-sm font-bold text-ink sm:text-right">
                {t.pickup_location}
              </span>
            </div>

            <div className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
              <span className="flex items-center gap-1.5 text-sm text-muted">
                <MapPin className="h-4 w-4 shrink-0 text-nile" /> {tr('status.dropoff')}
              </span>
              <span className="min-w-0 break-words text-sm font-bold text-ink sm:text-right">
                {t.dropoff_location}
              </span>
            </div>

            <div className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
              <span className="flex items-center gap-1.5 text-sm text-muted">
                <Calendar className="h-4 w-4 shrink-0 text-nile" /> {tr('status.pickupTime')}
              </span>
              <span className="flex flex-col items-start gap-0.5 text-sm font-bold text-ink sm:flex-row sm:items-center sm:gap-2 sm:text-right">
                <span className="whitespace-nowrap">
                  {new Date(t.pickup_at).toLocaleDateString([], {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
                <span className="whitespace-nowrap text-muted">
                  {new Date(t.pickup_at).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </span>
            </div>

            <div className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
              <span className="text-sm text-muted">{tr('status.travelers')}</span>
              <span className="whitespace-nowrap text-sm font-bold text-ink sm:text-right">
                {t.passengers} {tr('status.passengers')}
              </span>
            </div>

            {t.vehicle_type && (
              <div className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                <span className="flex items-center gap-1.5 text-sm text-muted">
                  <Car className="h-4 w-4 shrink-0 text-nile" /> {tr('status.vehicleAndTrip')}
                </span>
                <span className="break-words text-sm font-bold text-ink sm:text-right uppercase">
                  {t.vehicle_type} · {t.trip_type ? t.trip_type.replace('-', ' ') : 'one-way'}
                </span>
              </div>
            )}

            {guestOwnNotes && (
              <div className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                <span className="text-sm text-muted">{tr('status.specialRequests')}</span>
                <span className="min-w-0 break-words text-sm font-medium text-ink sm:text-right">
                  {guestOwnNotes}
                </span>
              </div>
            )}

            {/* Price Row */}
            <div className="mt-2 -mx-4 rounded-xl border border-ink/10 bg-sand/50 px-4 py-4 sm:-mx-5 sm:px-5">
              <span className="block break-words text-sm font-bold uppercase tracking-wide text-muted">
                {priceLabel}
              </span>

              {displayPrice != null ? (
                <div className="mt-1 break-words text-[1.75rem] font-black leading-tight text-ink sm:text-4xl">
                  {format(displayPrice)} USD
                </div>
              ) : (
                <div className="mt-1 text-2xl font-black text-ink">{tr('status.toBeConfirmed')}</div>
              )}

              <p className="mt-3 text-sm text-muted">
                {tr('status.cashNotice')}
              </p>

              <span className="mt-3 inline-flex max-w-full items-center break-words rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 sm:text-sm">
                {tr('status.payCashAtDropoff')}
              </span>
            </div>
          </div>

          {/* Contact Submarina Trips Directly */}
          <div className="mt-6 flex flex-col sm:flex-row items-center gap-3">
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-5 py-3 text-xs font-bold text-white shadow-md transition-all hover:bg-emerald-600 sm:flex-1"
              >
                <MessageCircle className="h-4 w-4 fill-white" />
                <span>{tr('status.chatWhatsApp')}</span>
              </a>
            )}

            <button
              type="button"
              onClick={copyTripLink}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full border border-ink/20 bg-white px-5 py-3 text-xs font-bold text-ink transition-colors hover:bg-sand sm:w-auto"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
              <span>{copied ? tr('status.linkCopied') : tr('status.saveTripLink')}</span>
            </button>
          </div>

          {/* Cancellation button */}
          {['pending', 'approved'].includes(t.status) && (
            <div className="mt-8 text-center border-t border-ink/10 pt-6">
              <button
                type="button"
                disabled={cancelling}
                onClick={cancelTrip}
                className="text-xs font-bold text-red-600 hover:text-red-800 underline decoration-red-300 underline-offset-4 transition-colors"
              >
                {cancelling ? tr('status.cancelling') : tr('status.cancelReservation')}
              </button>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
