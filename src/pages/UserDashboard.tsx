import { useEffect, useState, useMemo, FormEvent } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { supabase, Booking, resolveDriverPhone } from '../lib/supabase'
import { useCurrency } from '../context/CurrencyContext'
import { useI18n } from '../context/I18nContext'
import ImageUpload from '../components/ImageUpload'
import CustomSelect, { SelectOption } from '../components/ui/CustomSelect'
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
  User,
  Edit3,
  X,
  Check,
  Camera,
  Phone,
  Filter,
} from 'lucide-react'

export default function UserDashboard() {
  const nav = useNavigate()
  const { isRtl, t } = useI18n()
  const { format } = useCurrency()
  const [user, setUser] = useState<any>(null)
  const [trips, setTrips] = useState<Booking[]>([])
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'cancelled'>('all')
  const [driverPhone, setDriverPhone] = useState(() => resolveDriverPhone())
  const [loading, setLoading] = useState(true)

  // Profile modal state
  const [profileModalOpen, setProfileModalOpen] = useState(false)
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)
  const [profileSuccessMsg, setProfileSuccessMsg] = useState('')
  const [profileError, setProfileError] = useState('')

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user: u } }) => {
      if (!u) {
        nav('/auth')
      } else {
        setUser(u)
        setFullName(u.user_metadata?.full_name || u.email?.split('@')[0] || '')
        setPhone(u.user_metadata?.phone || '')
        setAvatarUrl(u.user_metadata?.avatar_url || '')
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
    const { data } = await supabase.rpc('get_my_trips')
    setTrips((data as Booking[]) ?? [])
    setLoading(false)
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    nav('/')
  }

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault()
    setSavingProfile(true)
    setProfileError('')
    setProfileSuccessMsg('')

    const { data, error } = await supabase.auth.updateUser({
      data: {
        full_name: fullName.trim(),
        phone: phone.trim(),
        avatar_url: avatarUrl,
      },
    })

    setSavingProfile(false)
    if (error) {
      setProfileError(error.message)
    } else if (data.user) {
      setUser(data.user)
      setProfileSuccessMsg('Profile updated successfully!')
      setTimeout(() => {
        setProfileSuccessMsg('')
        setProfileModalOpen(false)
      }, 1200)
    }
  }

  const displayName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Traveler'
  const userPhoto = user?.user_metadata?.avatar_url || ''

  const filterOptions = useMemo<SelectOption<'all' | 'pending' | 'approved' | 'cancelled'>[]>(() => [
    { value: 'all', label: `All Trips (${trips.length})` },
    { value: 'pending', label: `Pending (${trips.filter((t) => t.status === 'pending').length})` },
    { value: 'approved', label: `Confirmed (${trips.filter((t) => t.status === 'approved').length})` },
    { value: 'cancelled', label: `Cancelled (${trips.filter((t) => t.status === 'cancelled').length})` },
  ], [trips])

  const filteredTrips = useMemo(() => {
    if (statusFilter === 'all') return trips
    return trips.filter((t) => t.status === statusFilter)
  }, [trips, statusFilter])

  if (loading && !user) {
    return (
      <main className="min-h-screen px-4 pt-36 text-center text-muted">
        Loading your account…
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-sand/30 px-3 sm:px-6 pt-24 sm:pt-28 pb-24 overflow-x-hidden">
      <div className="mx-auto max-w-[1000px] w-full min-w-0">
        {/* Header with Traveler Profile Card */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-6 pb-6 sm:pb-8 border-b border-ink/10 min-w-0">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            {/* Avatar / Photo */}
            <div className="relative group shrink-0">
              <div className="flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-2xl bg-nile/15 text-nile overflow-hidden border-2 border-nile/30 shadow-md">
                {userPhoto ? (
                  <img
                    src={userPhoto}
                    alt={displayName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User className="h-8 w-8 text-nile" />
                )}
              </div>
              <button
                type="button"
                onClick={() => setProfileModalOpen(true)}
                className="absolute -bottom-1.5 -right-1.5 rounded-full bg-nile p-1.5 text-white shadow hover:scale-110 transition-transform"
                title="Edit Photo & Profile"
              >
                <Camera className="h-3 w-3" />
              </button>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                <p className="text-xs font-black uppercase tracking-wider text-nile truncate">{t('dashboard.hubBadge')}</p>
              </div>
              <h1 className="mt-0.5 text-xl sm:text-3xl font-black text-ink flex items-center gap-2 break-words">
                <span className="truncate">{displayName}</span>
              </h1>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted mt-1 break-words">
                <span className="break-all">{user?.email}</span>
                {user?.user_metadata?.phone && (
                  <span className="flex items-center gap-1 font-semibold text-ink shrink-0">
                    <Phone className="h-3 w-3 text-nile" />
                    <span>{user.user_metadata.phone}</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Responsive Action Buttons (Grid on mobile, flex on desktop - zero horizontal overflow) */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 w-full sm:w-auto mt-4 sm:mt-0">
            <button
              type="button"
              onClick={() => setProfileModalOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-ink/15 bg-white px-3.5 sm:px-4 py-2.5 text-xs font-bold text-ink hover:bg-sand transition-colors shadow-sm min-h-[44px] min-w-0 w-full sm:w-auto"
            >
              <Edit3 className="h-3.5 w-3.5 text-nile shrink-0" />
              <span className="truncate">{t('dashboard.editProfile')}</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-ink/15 bg-white px-3.5 sm:px-4 py-2.5 text-xs font-bold text-ink hover:bg-sand transition-colors shadow-sm min-h-[44px] min-w-0 w-full sm:w-auto"
              title={t('dashboard.logOut')}
            >
              <LogOut className="h-3.5 w-3.5 text-muted shrink-0" />
              <span className="truncate sm:hidden">{t('dashboard.logOut')}</span>
            </button>

            <a
              href="/#book"
              className="col-span-2 sm:w-auto pill-nile text-xs font-bold shadow-md hover:shadow-lg inline-flex items-center justify-center gap-1.5 min-h-[44px] w-full"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>{t('dashboard.bookTrip')}</span>
            </a>
          </div>
        </div>

        {/* Trips List Header & Custom Filter */}
        <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <h2 className="text-lg sm:text-xl font-black text-ink">
            {t('dashboard.myBookings') || 'My Bookings'}
          </h2>
          {trips.length > 0 && (
            <div className="w-full sm:w-56">
              <CustomSelect
                value={statusFilter}
                onChange={setStatusFilter}
                options={filterOptions}
                ariaLabel="Filter bookings by status"
              />
            </div>
          )}
        </div>

        {/* Trips List */}
        <div className="mt-4 space-y-4 sm:space-y-6 min-w-0">
          {loading ? (
            <div className="py-20 text-center text-muted">{t('dashboard.loading')}</div>
          ) : trips.length === 0 ? (
            <div className="rounded-3xl bg-white p-8 sm:p-12 text-center border border-ink/10 shadow-sm">
              <Car className="mx-auto h-12 w-12 text-muted/40 mb-3" />
              <h3 className="text-xl font-bold text-ink">{t('dashboard.noBookings')}</h3>
              <p className="text-sm text-muted mt-1 max-w-md mx-auto">
                {t('dashboard.noBookingsSub')}
              </p>
              <a href="/#book" className="pill-nile mt-6 inline-block text-xs">
                {t('dashboard.browseTrips')}
              </a>
            </div>
          ) : filteredTrips.length === 0 ? (
            <div className="rounded-3xl bg-white p-8 text-center border border-ink/10 shadow-sm">
              <p className="text-sm text-muted">No {statusFilter} bookings found.</p>
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className="mt-3 text-xs font-bold text-nile hover:underline"
              >
                View all bookings
              </button>
            </div>
          ) : (
            filteredTrips.map((b) => {
              const isApproved = b.status === 'approved'
              const isPending = b.status === 'pending'
              const isRejected = b.status === 'rejected'
              const confirmedPrice =
                b.final_price_egp != null && Number(b.final_price_egp) > 0 ? Number(b.final_price_egp) : null
              const estimatedPrice =
                b.price_usd != null && Number(b.price_usd) > 0
                  ? Number(b.price_usd)
                  : b.est_price_egp != null && Number(b.est_price_egp) > 0
                  ? Number(b.est_price_egp)
                  : null

              const cashPrice = confirmedPrice ?? estimatedPrice
              const priceLabel = confirmedPrice
                ? t('status.confirmedCashPrice')
                : estimatedPrice
                ? t('status.estimatedCashPrice')
                : t('status.toBeConfirmed')

              const guestNotes = b.notes
                ? b.notes.replace(/^\[.*?\]\s*(•\s*Guest notes:\s*)?/i, '').trim()
                : null

              const waMsg = encodeURIComponent(
                `Hello Submarina Trips! I am checking in about my trip (${b.pickup_location} → ${b.dropoff_location}) booked for ${new Date(b.pickup_at).toLocaleDateString()}.`
              )
              const waUrl = driverPhone ? `https://wa.me/${driverPhone}?text=${waMsg}` : null

              return (
                <article
                  key={b.id}
                  className="overflow-hidden rounded-3xl bg-white p-4 sm:p-8 shadow-md border border-ink/10 transition-all hover:shadow-xl min-w-0 break-words"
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
                        {b.pickup_location} {isRtl ? '←' : '→'} {b.dropoff_location}
                      </h2>
                    </div>

                    <div className="text-left sm:text-right">
                      <span className="text-xs font-bold uppercase tracking-wider text-muted block">
                        {priceLabel}
                      </span>
                      <span className="whitespace-nowrap text-2xl font-black text-ink">
                        {cashPrice ? `${format(cashPrice)} USD` : t('status.toBeConfirmed')}
                      </span>
                    </div>
                  </div>

                  {/* Trip details */}
                  <div className="mt-4 grid gap-3 sm:grid-cols-2 text-xs sm:text-sm text-ink/90">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-nile shrink-0" />
                      <span>
                        <strong>{t('status.pickupTime')}:</strong>{' '}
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
                        <strong>{t('status.pickupTime')}:</strong>{' '}
                        {new Date(b.pickup_at).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-nile shrink-0" />
                      <span>
                        <strong>{t('status.travelers')}:</strong> {b.passengers} Guests · {b.bags} Bags
                      </span>
                    </div>

                    {b.vehicle_type && (
                      <div className="flex items-center gap-2">
                        <Car className="h-4 w-4 text-nile shrink-0" />
                        <span className="capitalize">
                          <strong>{t('status.vehicleAndTrip')}:</strong> {b.vehicle_type} ({b.trip_type ? b.trip_type.replace('-', ' ') : 'one way'})
                        </span>
                      </div>
                    )}

                    {guestNotes && (
                      <div className="sm:col-span-2 text-xs text-muted">
                        <strong>{t('status.specialRequests')}:</strong> {guestNotes}
                      </div>
                    )}
                  </div>

                  {/* Note from Dispatch */}
                  {b.driver_note && (
                    <div className="mt-4 rounded-2xl bg-sand/60 p-4 border border-ink/10 text-xs text-ink">
                      <span className="font-bold text-nile block mb-0.5">{t('status.dispatchMessage')}</span>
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
                        <span>{t('dashboard.chatDriver')}</span>
                      </a>
                    )}
                  </div>
                </article>
              )
            })
          )}
        </div>
      </div>

      {/* Edit Profile Modal */}
      {profileModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-md rounded-3xl bg-white p-5 sm:p-8 shadow-2xl border border-ink/10 animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto overflow-x-hidden">
            <div className="flex items-center justify-between pb-4 border-b border-ink/10">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-nile/10 text-nile">
                  <User className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-xl font-black text-ink">{t('dashboard.modalTitle')}</h3>
                  <p className="text-xs text-muted">{t('dashboard.modalSub')}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setProfileModalOpen(false)}
                className="rounded-full p-1.5 text-muted hover:bg-sand hover:text-ink transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {profileError && (
              <div className="mt-4 rounded-xl bg-red-50 p-3 text-xs font-bold text-red-700 border border-red-200">
                {profileError}
              </div>
            )}

            {profileSuccessMsg && (
              <div className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-bold text-emerald-800 border border-emerald-200">
                <Check className="h-4 w-4 text-emerald-600" />
                <span>{profileSuccessMsg}</span>
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="mt-6 space-y-5">
              {/* Profile Photo Upload */}
              <ImageUpload
                label={t('dashboard.avatarLabel')}
                currentUrl={avatarUrl}
                folder="travelers"
                onImageUploaded={(url) => setAvatarUrl(url)}
              />

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1.5">
                  {t('dashboard.fullNameLabel')}
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Sarah Jenkins"
                  className="w-full rounded-2xl border border-ink/15 bg-white px-4 py-3 text-sm focus:border-nile focus:outline-none focus:ring-2 focus:ring-nile/20"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1.5">
                  {t('dashboard.phoneLabel')}
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. +44 7123 456789"
                  className="w-full rounded-2xl border border-ink/15 bg-white px-4 py-3 text-sm focus:border-nile focus:outline-none focus:ring-2 focus:ring-nile/20"
                />
                <p className="mt-1 text-[11px] text-muted">
                  {t('dashboard.phoneHint')}
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-ink/10">
                <button
                  type="button"
                  onClick={() => setProfileModalOpen(false)}
                  className="rounded-full px-5 py-2.5 text-xs font-bold text-muted hover:bg-sand"
                >
                  {t('dashboard.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="pill-nile text-xs font-bold shadow-md hover:shadow-lg disabled:opacity-50"
                >
                  {savingProfile ? t('dashboard.saving') : t('dashboard.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  )
}

