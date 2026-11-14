import { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { supabase, Booking, resolveDriverPhone } from '../lib/supabase'
import { useCurrency } from '../context/CurrencyContext'
import {
  Car,
  Calendar,
  Clock,
  MapPin,
  MessageCircle,
  LogOut,
  Plus,
  AlertCircle,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  XCircle,
} from 'lucide-react'

export default function UserDashboard() {
  const nav = useNavigate()
  const { format } = useCurrency()
  const [user, setUser] = useState<any>(null)
  const [trips, setTrips] = useState<Booking[]>([])
  const [driverPhone, setDriverPhone] = useState(() => resolveDriverPhone())
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user: u } }) => {
      if (!u) {
        nav('/auth')
      } else {
        setUser(u)
        loadTrips()
      }
    })
  }, [nav])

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

  async function loadTrips() {
    setLoading(true)
    // Use the get_my_trips() RPC — it's security-definer and already scoped to
    // auth.uid(). Fetching from the table with .select('*') would return ALL
    // bookings if the RLS policy isn't applied correctly; the RPC is safer.
    const { data } = await supabase.rpc('get_my_trips')
    setTrips((data as Booking[]) ?? [])
    setLoading(false)
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    nav('/')
  }

  if (loading && !user) {
    return (
      <main className="min-h-screen px-6 pt-36 text-center text-muted">
        Loading your account…
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-sand/30 px-6 pt-28 pb-24">
      <div className="mx-auto max-w-[1000px]">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-8 border-b border-ink/10">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
              <p className="text-xs font-bold uppercase tracking-wider text-nile">Traveler Hub</p>
            </div>
            <h1 className="mt-1 text-3xl sm:text-4xl font-black text-ink">My Luxor Journeys</h1>
            <p className="text-sm text-muted mt-0.5">
              Signed in as <strong>{user?.email}</strong>
            </p>
            <p className="mt-1 text-xs text-muted">
              Converted prices are daily estimates. Cash is paid to Mostafa in EGP at drop-off.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="/#book"
              className="pill-nile text-xs font-bold shadow-md hover:shadow-lg inline-flex items-center gap-1.5"
            >
              <Plus className="h-4 w-4" />
              <span>Book New Trip</span>
            </a>

            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 bg-white px-4 py-2.5 text-xs font-bold text-ink hover:bg-sand transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Log Out</span>
            </button>
          </div>
        </div>

        {/* Trips List */}
        <div className="mt-8 space-y-6">
          {loading ? (
            <div className="py-20 text-center text-muted">Loading reservations…</div>
          ) : trips.length === 0 ? (
            <div className="rounded-3xl bg-white p-12 text-center border border-ink/10 shadow-sm">
              <Car className="mx-auto h-12 w-12 text-muted/40 mb-3" />
              <h3 className="text-xl font-bold text-ink">No bookings yet</h3>
              <p className="text-sm text-muted mt-1 max-w-md mx-auto">
                Ready to explore the Valley of the Kings, Aswan, or the Red Sea? Request your first trip with Captain Mostafa now.
              </p>
              <a href="/#book" className="pill-nile mt-6 inline-block text-xs">
                Browse Popular Trips
              </a>
            </div>
          ) : (
            trips.map((b) => {
              const isApproved = b.status === 'approved'
              const isPending = b.status === 'pending'
              const isRejected = b.status === 'rejected'
              const cashPrice = b.final_price_egp ?? b.est_price_egp

              const waMsg = encodeURIComponent(
                `Hello Captain Mostafa! I am checking in about my trip (${b.pickup_location} → ${b.dropoff_location}) booked for ${new Date(b.pickup_at).toLocaleDateString()}.`
              )
              const waUrl = driverPhone ? `https://wa.me/${driverPhone}?text=${waMsg}` : null

              return (
                <article
                  key={b.id}
                  className="overflow-hidden rounded-3xl bg-white p-6 sm:p-8 shadow-md border border-ink/10 transition-all hover:shadow-xl"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-ink/10">
                    <div>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
                          isApproved
                            ? 'bg-emerald-100 text-emerald-800'
                            : isPending
                            ? 'bg-amber-100 text-amber-800'
                            : isRejected
                            ? 'bg-red-100 text-red-800'
                            : 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {isApproved && <CheckCircle2 className="h-3.5 w-3.5" />}
                        {isPending && <Clock className="h-3.5 w-3.5" />}
                        {isRejected && <XCircle className="h-3.5 w-3.5" />}
                        <span>{b.status}</span>
                      </span>

                      <h2 className="mt-3 text-2xl font-black text-ink">
                        {b.pickup_location} → {b.dropoff_location}
                      </h2>
                    </div>

                    <div className="text-left sm:text-right">
                      <span className="text-xs font-bold uppercase tracking-wider text-muted block">
                        Cash on Dropoff
                      </span>
                      <span className="whitespace-nowrap text-2xl font-black text-ink">
                        {cashPrice ? format(cashPrice) : 'To be confirmed'}
                      </span>
                    </div>
                  </div>

                  {/* Trip details */}
                  <div className="mt-4 grid gap-3 sm:grid-cols-2 text-xs sm:text-sm text-ink/90">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-nile shrink-0" />
                      <span>
                        <strong>Date:</strong>{' '}
                        {new Date(b.pickup_at).toLocaleDateString(undefined, {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-nile shrink-0" />
                      <span>
                        <strong>Pickup Time:</strong>{' '}
                        {new Date(b.pickup_at).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-nile shrink-0" />
                      <span>
                        <strong>Travelers:</strong> {b.passengers} Guests · {b.bags} Bags
                      </span>
                    </div>
                  </div>

                  {/* Note from Mostafa */}
                  {b.driver_note && (
                    <div className="mt-4 rounded-2xl bg-sand/60 p-4 border border-ink/10 text-xs text-ink">
                      <span className="font-bold text-nile block mb-0.5">Note from Captain Mostafa:</span>
                      <p className="italic font-medium">"{b.driver_note}"</p>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-ink/10">
                    {b.public_token && (
                      <Link
                        to={`/trip/${b.public_token}`}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-nile hover:underline"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>View Live Status Page</span>
                      </Link>
                    )}

                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-600 transition-all ml-auto"
                      >
                        <MessageCircle className="h-4 w-4 fill-white" />
                        <span>WhatsApp Captain Mostafa</span>
                      </a>
                    )}
                  </div>
                </article>
              )
            })
          )}
        </div>
      </div>
    </main>
  )
}

