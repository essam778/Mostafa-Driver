import { useCallback, useEffect, useState, FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase, Booking, Destination, DriverProfile } from '../../lib/supabase'
import { POPULAR_TRIPS } from '../../data/trips'
import { useCurrency } from '../../context/CurrencyContext'
import { convert, formatPrice } from '../../lib/currency'
import ImageUpload from '../../components/ImageUpload'
import {
  Car,
  Check,
  X,
  Phone,
  MessageCircle,
  Calendar,
  Users,
  Briefcase,
  AlertCircle,
  LogOut,
  MapPin,
  Clock,
  Search,
  Plus,
  Edit2,
  Trash2,
  User,
  CheckCircle,
  Save,
  Bell,
  BellRing,
  Volume2,
} from 'lucide-react'

// Web Audio API chime generator for real-time order alerts
function playBookingChime() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext
    if (!AudioContextClass) return
    const ctx = new AudioContextClass()
    const now = ctx.currentTime

    const osc1 = ctx.createOscillator()
    const osc2 = ctx.createOscillator()
    const gain = ctx.createGain()

    osc1.type = 'sine'
    osc1.frequency.setValueAtTime(784, now) // G5
    osc1.frequency.exponentialRampToValueAtTime(1046.5, now + 0.12) // C6
    osc1.frequency.exponentialRampToValueAtTime(1318.5, now + 0.28) // E6

    osc2.type = 'triangle'
    osc2.frequency.setValueAtTime(392, now) // G4
    osc2.frequency.exponentialRampToValueAtTime(523.25, now + 0.12) // C5
    osc2.frequency.exponentialRampToValueAtTime(659.25, now + 0.28) // E5

    gain.gain.setValueAtTime(0.35, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9)

    osc1.connect(gain)
    osc2.connect(gain)
    gain.connect(ctx.destination)

    osc1.start(now)
    osc2.start(now)
    osc1.stop(now + 0.9)
    osc2.stop(now + 0.9)
  } catch {
    // Audio autoplay restrictions before interaction
  }
}

function sendBrowserNotification(title: string, body: string) {
  try {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, {
        body,
        icon: '/logo.svg',
        tag: 'ride-luxor-order',
      } as any)
    }
    if ('vibrate' in navigator) {
      navigator.vibrate([250, 100, 250])
    }
  } catch {
    // Notification error
  }
}

type DecisionType = 'approved' | 'rejected'
type MainView = 'bookings' | 'trips' | 'profile'

export default function Dashboard() {
  const nav = useNavigate()
  const { rates } = useCurrency()
  const [mainView, setMainView] = useState<MainView>('bookings')
  const [rows, setRows] = useState<Booking[]>([])
  const [destinations, setDestinations] = useState<Destination[]>([])
  const [profile, setProfile] = useState<DriverProfile | null>(null)
  const [err, setErr] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [loading, setLoading] = useState(true)
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null)
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>(() => {
    return typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'default'
  })
  const [newBookingAlert, setNewBookingAlert] = useState<any>(null)

  // Booking filtering (Added 'rejected' tab!)
  const [activeTab, setActiveTab] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending')
  const [search, setSearch] = useState('')

  // Booking Decision Modal
  const [activeBooking, setActiveBooking] = useState<Booking | null>(null)
  const [modalMode, setModalMode] = useState<DecisionType | null>(null)
  const [finalPrice, setFinalPrice] = useState<string>('')
  const [driverNote, setDriverNote] = useState<string>('')
  const [saving, setSaving] = useState(false)

  // Trip Edit / Create Modal
  const [editingTrip, setEditingTrip] = useState<Partial<Destination> | null>(null)
  const [isNewTrip, setIsNewTrip] = useState(false)

  // Driver Profile Form State
  const [profilePhoto, setProfilePhoto] = useState('')
  const [profileName, setProfileName] = useState('')
  const [profileTitle, setProfileTitle] = useState('')
  const [profileBio, setProfileBio] = useState('')
  const [profilePhone, setProfilePhone] = useState('')
  const [profileCar, setProfileCar] = useState('')
  const [profileExp, setProfileExp] = useState(12)

  const loadData = useCallback(async () => {
    // 1. Strict Auth Verification
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) {
      setIsAuthorized(false)
      nav('/admin/login', { replace: true })
      return
    }

    const { data: ok, error: rpcErr } = await supabase.rpc('is_driver')
    if (rpcErr || !ok) {
      setIsAuthorized(false)
      nav('/admin/login', { replace: true })
      return
    }

    setIsAuthorized(true)
    setLoading(true)

    // All three queries fire in parallel — no sequential waterfall
    const [bookingsRes, destsRes, profileRes] = await Promise.all([
      supabase
        .from('bookings')
        // Only columns rendered in the booking card
        .select('id,public_token,user_id,guest_name,guest_phone,guest_email,pickup_location,dropoff_location,pickup_at,passengers,bags,notes,est_price_egp,final_price_egp,status,driver_note,created_at')
        .order('pickup_at', { ascending: false }),
      supabase
        .from('destinations')
        .select('id,slug,name,description,image_url,est_price_egp,pickup_default,dropoff_default,duration,distance,badge,is_active,sort_order')
        .order('sort_order', { ascending: true }),
      supabase
        .from('driver_profile')
        .select('id,name,title,photo_url,bio,phone,experience_years,car_model,rating,reviews_count,is_available,updated_at')
        .limit(1)
        .maybeSingle(),
    ])

    setRows((bookingsRes.data as Booking[]) ?? [])
    setDestinations((destsRes.data as Destination[]) ?? [])

    const profileData = profileRes.data
    if (profileData) {
      setProfile(profileData as DriverProfile)
      setProfilePhoto(profileData.photo_url || '')
      setProfileName(profileData.name || 'Captain Mostafa')
      setProfileTitle(profileData.title || 'Private Tourism Driver')
      setProfileBio(profileData.bio || '')
      setProfilePhone(profileData.phone || '201000000000')
      setProfileCar(profileData.car_model || '')
      setProfileExp(profileData.experience_years || 12)
    }

    setLoading(false)
  }, [nav])

  async function enableNotifications() {
    if ('Notification' in window) {
      const res = await Notification.requestPermission()
      setNotificationPermission(res)
      if (res === 'granted') {
        playBookingChime()
        sendBrowserNotification('🔔 Notifications Active!', 'Captain Mostafa will receive instant alerts for every ride.')
      }
    }
  }

  useEffect(() => {
    loadData()
    const ch = supabase
      .channel('driver-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, (payload) => {
        if (payload.eventType === 'INSERT') {
          // New trip ordered in real-time!
          playBookingChime()
          const newRow = payload.new as any
          const guest = newRow?.guest_name || 'A traveler'
          const route = `${newRow?.pickup_location || 'Luxor'} → ${newRow?.dropoff_location || 'Destination'}`
          sendBrowserNotification('🚕 New Ride Request!', `${guest}: ${route}`)
          setNewBookingAlert({ guest, route, id: newRow?.id, time: new Date().toLocaleTimeString() })
        }
        loadData()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'destinations' }, loadData)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'driver_profile' }, loadData)
      .subscribe()
    return () => {
      supabase.removeChannel(ch)
    }
  }, [loadData])

  function showNotification(msg: string) {
    setSuccessMsg(msg)
    setTimeout(() => setSuccessMsg(''), 4000)
  }

  // --- Booking Decision Handlers ---
  function openBookingModal(b: Booking, decision: DecisionType) {
    setActiveBooking(b)
    setModalMode(decision)
    if (decision === 'approved') {
      const defaultPrice = b.est_price_egp ? String(b.est_price_egp) : ''
      setFinalPrice(defaultPrice)
      setDriverNote(
        `Hello ${b.guest_name}! Captain Mostafa here. Your trip from ${b.pickup_location} to ${b.dropoff_location} is confirmed! See you at ${new Date(b.pickup_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`
      )
    } else {
      setDriverNote('Sorry, I am already booked at this time. Wishing you a safe and wonderful stay in Egypt!')
    }
  }

  function closeBookingModal() {
    setActiveBooking(null)
    setModalMode(null)
    setFinalPrice('')
    setDriverNote('')
    setSaving(false)
  }

  async function handleConfirmDecision(openWhatsAppAfter: boolean = false) {
    if (!activeBooking || !modalMode) return
    setSaving(true)
    setErr('')

    const price = modalMode === 'approved' ? Number(finalPrice) || null : null
    const note = driverNote.trim() || null

    const { error } = await supabase.rpc('decide_booking', {
      p_id: activeBooking.id,
      p_decision: modalMode,
      p_final_price: price,
      p_note: note,
    })

    setSaving(false)

    if (error) {
      setErr(error.message)
      return
    }

    showNotification(`Booking ${modalMode === 'approved' ? 'Approved' : 'Declined'} successfully!`)

    if (openWhatsAppAfter && activeBooking.guest_phone) {
      const cleanPhone = activeBooking.guest_phone.replace(/\D/g, '')
      const msg = encodeURIComponent(
        driverNote || `Hello ${activeBooking.guest_name}! Captain Mostafa here. Your trip is ${modalMode}.`
      )
      window.open(`https://wa.me/${cleanPhone}?text=${msg}`, '_blank')
    }

    closeBookingModal()
    loadData()
  }

  async function handleDeleteBooking(id: string) {
    if (!window.confirm('Are you sure you want to permanently delete this reservation record?')) return
    setErr('')

    // Try direct delete or RPC
    let { error } = await supabase.from('bookings').delete().eq('id', id)
    if (error) {
      const retry = await supabase.rpc('delete_booking', { p_id: id })
      error = retry.error
    }

    if (error) {
      setErr(error.message)
    } else {
      showNotification('Reservation record deleted.')
      loadData()
    }
  }

  // --- Trip / Destination Handlers ---
  function handleOpenCreateTrip() {
    setEditingTrip({
      name: '',
      slug: '',
      pickup_default: 'Luxor',
      dropoff_default: '',
      description: '',
      est_price_egp: 1000,
      image_url: 'https://images.unsplash.com/photo-1568322445389-f64ac2515020?auto=format&fit=crop&w=800&q=80',
      duration: 'Full Day',
      distance: 'Local Tour',
      badge: 'Popular',
      is_active: true,
    })
    setIsNewTrip(true)
  }

  function handleOpenEditTrip(dest: Destination) {
    setEditingTrip({ ...dest })
    setIsNewTrip(false)
  }

  async function handleSaveTrip(e: FormEvent) {
    e.preventDefault()
    if (!editingTrip) return
    setSaving(true)
    setErr('')

    const payload = {
      name: editingTrip.name,
      slug: editingTrip.slug || editingTrip.name?.toLowerCase().replace(/\s+/g, '-'),
      pickup_default: editingTrip.pickup_default || 'Luxor',
      dropoff_default: editingTrip.dropoff_default,
      description: editingTrip.description,
      est_price_egp: Number(editingTrip.est_price_egp) || 0,
      image_url: editingTrip.image_url,
      duration: editingTrip.duration,
      distance: editingTrip.distance,
      badge: editingTrip.badge,
      is_active: editingTrip.is_active ?? true,
    }

    if (isNewTrip) {
      const { error } = await supabase.from('destinations').insert([payload])
      if (error) setErr(error.message)
      else showNotification('New trip created and live on website!')
    } else if (editingTrip.id) {
      const { error } = await supabase.from('destinations').update(payload).eq('id', editingTrip.id)
      if (error) setErr(error.message)
      else showNotification('Trip details updated and synced!')
    }

    setSaving(false)
    setEditingTrip(null)
    loadData()
  }

  async function handleDeleteTrip(id: string) {
    if (!window.confirm('Are you sure you want to delete this trip route from the website?')) return
    const { error } = await supabase.from('destinations').delete().eq('id', id)
    if (error) setErr(error.message)
    else {
      showNotification('Trip deleted.')
      loadData()
    }
  }

  // --- Driver Profile Handlers ---
  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setErr('')

    const payload = {
      name: profileName,
      title: profileTitle,
      photo_url: profilePhoto,
      bio: profileBio,
      phone: profilePhone,
      car_model: profileCar,
      experience_years: Number(profileExp),
      updated_at: new Date().toISOString(),
    }

    if (profile?.id) {
      const { error } = await supabase.from('driver_profile').update(payload).eq('id', profile.id)
      if (error) setErr(error.message)
      else showNotification('Profile and photo updated successfully!')
    } else {
      const { error } = await supabase.from('driver_profile').insert([payload])
      if (error) setErr(error.message)
      else showNotification('Profile created!')
    }

    setSaving(false)
    loadData()
  }

  // Bookings calculations
  const pending = rows.filter((r) => r.status === 'pending')
  const approved = rows.filter((r) => r.status === 'approved')
  const rejected = rows.filter((r) => r.status === 'rejected')

  const displayedRows = rows
    .filter((r) => {
      if (activeTab === 'pending') return r.status === 'pending'
      if (activeTab === 'approved') return r.status === 'approved'
      if (activeTab === 'rejected') return r.status === 'rejected'
      return true
    })
    .filter((r) => {
      if (!search) return true
      const q = search.toLowerCase()
      return (
        r.guest_name?.toLowerCase().includes(q) ||
        r.pickup_location?.toLowerCase().includes(q) ||
        r.dropoff_location?.toLowerCase().includes(q) ||
        r.guest_phone?.includes(q)
      )
    })

  if (isAuthorized === null) {
    return (
      <main className="min-h-screen bg-sand/30 flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-nile border-t-transparent" />
          <p className="text-xs font-black uppercase tracking-widest text-muted">Verifying Captain Credentials…</p>
        </div>
      </main>
    )
  }

  const handleLogOut = async () => {
    await supabase.auth.signOut()
    setIsAuthorized(false)
    nav('/admin/login', { replace: true })
  }

  return (
    <main className="min-h-screen bg-sand/30 px-6 pb-24 pt-28">
      <div className="mx-auto max-w-[1280px]">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-ink/10">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-3 w-3 rounded-full bg-emerald-500 animate-pulse" />
              <p className="text-xs font-black uppercase tracking-wider text-nile">Captain Admin Console</p>
            </div>
            <h1 className="mt-1 text-3xl sm:text-4xl font-black text-ink">Dispatch & Fleet Management</h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {notificationPermission !== 'granted' ? (
              <button
                type="button"
                onClick={enableNotifications}
                className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-500/30 px-3.5 py-2 text-xs font-bold text-amber-900 hover:bg-amber-500 hover:text-white transition-all shadow-sm"
                title="Enable sound chime and push alerts for new bookings"
              >
                <Bell className="h-3.5 w-3.5 text-amber-600 animate-bounce" />
                <span>Enable Sound & Push Alerts</span>
              </button>
            ) : (
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-bold text-emerald-800">
                <BellRing className="h-3.5 w-3.5 text-emerald-600" />
                <span>Live Audio & Push Active</span>
              </div>
            )}

            <button
              onClick={handleLogOut}
              className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-white px-5 py-2.5 text-xs font-bold text-ink hover:bg-sand transition-colors self-start shadow-sm"
            >
              <LogOut className="h-4 w-4" />
              <span>Secure Log Out</span>
            </button>
          </div>
        </div>

        {/* Real-time Order Alert Banner */}
        {newBookingAlert && (
          <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 p-4 text-white shadow-xl animate-in bounce-in duration-300">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm">
                <BellRing className="h-5 w-5 text-white animate-pulse" />
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-widest font-black text-amber-100">
                  🔔 NEW RIDE REQUEST RECEIVED! ({newBookingAlert.time})
                </p>
                <p className="text-sm font-bold text-white mt-0.5">
                  {newBookingAlert.guest} requested: <span className="underline decoration-white/60">{newBookingAlert.route}</span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 self-end sm:self-center">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('pending')
                  setMainView('bookings')
                  setNewBookingAlert(null)
                }}
                className="rounded-full bg-white px-4 py-2 text-xs font-black text-ink shadow hover:bg-sand transition-all"
              >
                Review Order Now
              </button>
              <button
                type="button"
                onClick={() => setNewBookingAlert(null)}
                className="p-1.5 rounded-full text-white/80 hover:text-white hover:bg-white/10 transition-colors"
                title="Dismiss"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Global Notifications */}
        {err && (
          <div className="mt-6 flex items-center gap-2 rounded-2xl bg-red-50 p-4 text-xs font-bold text-red-700 border border-red-200">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{err}</span>
          </div>
        )}

        {successMsg && (
          <div className="mt-6 flex items-center gap-2 rounded-2xl bg-emerald-50 p-4 text-xs font-bold text-emerald-800 border border-emerald-200 animate-in fade-in">
            <CheckCircle className="h-5 w-5 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Main View Navigation Tabs */}
        <div className="mt-8 flex flex-wrap gap-2 border-b border-ink/10 pb-4">
          <button
            type="button"
            onClick={() => setMainView('bookings')}
            className={`flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold transition-all ${
              mainView === 'bookings'
                ? 'bg-nile text-white shadow-md'
                : 'bg-white text-ink hover:bg-sand'
            }`}
          >
            <Car className="h-4 w-4" />
            <span>Passenger Reservations</span>
            {pending.length > 0 && (
              <span className="rounded-full bg-amber-400 text-ink px-2 py-0.5 text-xs font-black animate-pulse">
                {pending.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMainView('trips')}
            className={`flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold transition-all ${
              mainView === 'trips'
                ? 'bg-nile text-white shadow-md'
                : 'bg-white text-ink hover:bg-sand'
            }`}
          >
            <MapPin className="h-4 w-4" />
            <span>Manage Trips & Rates</span>
            <span className="rounded-full bg-sand px-2 py-0.5 text-xs text-ink font-bold">
              {destinations.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMainView('profile')}
            className={`flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold transition-all ${
              mainView === 'profile'
                ? 'bg-nile text-white shadow-md'
                : 'bg-white text-ink hover:bg-sand'
            }`}
          >
            <User className="h-4 w-4" />
            <span>Edit Captain Photo & Bio</span>
          </button>
        </div>

        {/* VIEW 1: BOOKINGS DISPATCH */}
        {mainView === 'bookings' && (
          <section className="mt-6">
            {/* Filter Tabs & Search */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
              <div className="flex items-center gap-1.5 bg-ink/5 p-1 rounded-2xl max-w-lg flex-wrap">
                <button
                  onClick={() => setActiveTab('pending')}
                  className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${
                    activeTab === 'pending'
                      ? 'bg-amber-500 text-white shadow-sm'
                      : 'text-ink/70 hover:text-ink hover:bg-white/60'
                  }`}
                >
                  <span>Pending</span>
                  <span className="rounded-full bg-black/20 px-2 py-0.5 text-[10px]">{pending.length}</span>
                </button>

                <button
                  onClick={() => setActiveTab('approved')}
                  className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${
                    activeTab === 'approved'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-ink/70 hover:text-ink hover:bg-white/60'
                  }`}
                >
                  <span>Approved</span>
                  <span className="rounded-full bg-black/20 px-2 py-0.5 text-[10px]">{approved.length}</span>
                </button>

                <button
                  onClick={() => setActiveTab('rejected')}
                  className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${
                    activeTab === 'rejected'
                      ? 'bg-red-700 text-white shadow-sm'
                      : 'text-ink/70 hover:text-ink hover:bg-white/60'
                  }`}
                >
                  <span>Rejected</span>
                  <span className="rounded-full bg-black/20 px-2 py-0.5 text-[10px]">{rejected.length}</span>
                </button>

                <button
                  onClick={() => setActiveTab('all')}
                  className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${
                    activeTab === 'all'
                      ? 'bg-ink text-white shadow-sm'
                      : 'text-ink/70 hover:text-ink hover:bg-white/60'
                  }`}
                >
                  <span>All ({rows.length})</span>
                </button>
              </div>

              {/* Search */}
              <div className="relative sm:w-72">
                <Search className="absolute left-3.5 top-3 h-4 w-4 text-muted" />
                <input
                  type="text"
                  placeholder="Search passenger, phone, hotel..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded-xl border border-ink/15 bg-white pl-10 pr-4 py-2 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-nile"
                />
              </div>
            </div>

            {/* Bookings List */}
            <div className="mt-6 space-y-4">
              {loading ? (
                <div className="py-20 text-center text-muted">Loading reservations…</div>
              ) : displayedRows.length === 0 ? (
                <div className="rounded-3xl bg-white p-12 text-center border border-ink/10 shadow-sm">
                  <Car className="mx-auto h-12 w-12 text-muted/40 mb-3" />
                  <h3 className="text-lg font-bold text-ink">No bookings found</h3>
                  <p className="text-xs text-muted mt-1">There are no {activeTab} bookings at this moment.</p>
                </div>
              ) : (
                displayedRows.map((b) => {
                  const cleanPhone = b.guest_phone.replace(/\D/g, '')
                  const isPending = b.status === 'pending'
                  const isApproved = b.status === 'approved'
                  const isRejected = b.status === 'rejected'

                  return (
                    <article
                      key={b.id}
                      className={`relative overflow-hidden rounded-3xl bg-white p-6 shadow-sm border transition-all ${
                        isPending
                          ? 'border-amber-400/80 ring-2 ring-amber-400/20'
                          : isApproved
                          ? 'border-emerald-500/30'
                          : isRejected
                          ? 'border-red-400/30 bg-red-50/20'
                          : 'border-ink/10'
                      }`}
                    >
                      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
                        <div className="flex-1 space-y-3">
                          <div className="flex flex-wrap items-center gap-3">
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-black uppercase tracking-wider ${
                                isPending
                                  ? 'bg-amber-100 text-amber-800'
                                  : isApproved
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : isRejected
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-gray-100 text-gray-700'
                              }`}
                            >
                              {b.status}
                            </span>

                            <div className="flex items-center gap-1.5 text-xs text-muted font-semibold">
                              <Calendar className="h-3.5 w-3.5" />
                              <span>{new Date(b.pickup_at).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</span>
                            </div>

                            <div className="flex items-center gap-1.5 text-xs text-muted font-semibold">
                              <Clock className="h-3.5 w-3.5" />
                              <span>{new Date(b.pickup_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            </div>
                          </div>

                          <h2 className="text-2xl font-black text-ink flex items-center gap-2">
                            <span>{b.pickup_location}</span>
                            <span className="text-nile">→</span>
                            <span>{b.dropoff_location}</span>
                          </h2>

                          <div className="flex flex-wrap items-center gap-y-2 gap-x-6 text-sm">
                            <div className="flex items-center gap-1.5 font-bold text-ink">
                              <span>👤 {b.guest_name}</span>
                            </div>
                            <div className="flex items-center gap-1 text-xs text-muted">
                              <Users className="h-3.5 w-3.5" />
                              <span>{b.passengers} Guests</span>
                            </div>
                            <div className="flex items-center gap-1 text-xs text-muted">
                              <Briefcase className="h-3.5 w-3.5" />
                              <span>{b.bags} Bags</span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-3 pt-1">
                            <a
                              href={`https://wa.me/${cleanPhone}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-full bg-[#25D366]/15 px-3 py-1 text-xs font-bold text-emerald-800 hover:bg-[#25D366]/25 transition-colors"
                            >
                              <MessageCircle className="h-3.5 w-3.5 text-[#25D366] fill-[#25D366]" />
                              <span>WhatsApp: {b.guest_phone}</span>
                            </a>
                            <a
                              href={`tel:${cleanPhone}`}
                              className="inline-flex items-center gap-1.5 rounded-full bg-sand px-3 py-1 text-xs font-bold text-ink hover:bg-sand/80 transition-colors"
                            >
                              <Phone className="h-3.5 w-3.5" />
                              <span>Call Passenger</span>
                            </a>
                          </div>

                          {b.notes && (
                            <div className="mt-2 rounded-xl bg-sand/60 p-3 text-xs text-ink/90 border border-ink/5">
                              <span className="font-bold text-muted block mb-0.5">Note from passenger:</span>
                              <p className="italic">"{b.notes}"</p>
                            </div>
                          )}

                          {b.driver_note && (
                            <div className="mt-2 rounded-xl bg-nile/5 p-3 text-xs text-nile border border-nile/10">
                              <span className="font-bold block mb-0.5">Your message to tourist:</span>
                              <p>"{b.driver_note}"</p>
                            </div>
                          )}
                        </div>

                        {/* Price & Decision Controls */}
                        <div className="flex flex-col items-start lg:items-end justify-between gap-4 border-t lg:border-t-0 lg:border-l border-ink/10 pt-4 lg:pt-0 lg:pl-6 min-w-[210px]">
                          <div className="text-left lg:text-right">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-muted block">
                              Cash Price
                            </span>
                            <span className="text-3xl font-black text-ink">
                              {b.final_price_egp ?? b.est_price_egp ?? '—'} <span className="text-sm font-bold text-muted">EGP</span>
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
                            {isPending ? (
                              <>
                                <button
                                  onClick={() => openBookingModal(b, 'approved')}
                                  className="flex-1 lg:flex-initial inline-flex items-center justify-center gap-1.5 rounded-full bg-nile px-5 py-2.5 text-xs font-bold text-white shadow hover:bg-ink transition-colors"
                                >
                                  <Check className="h-4 w-4" />
                                  <span>Approve</span>
                                </button>
                                <button
                                  onClick={() => openBookingModal(b, 'rejected')}
                                  className="inline-flex items-center justify-center gap-1 rounded-full border border-ink/20 bg-white px-4 py-2.5 text-xs font-bold text-ink hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition-colors"
                                >
                                  <X className="h-4 w-4" />
                                  <span>Reject</span>
                                </button>
                              </>
                            ) : (
                              <button
                                onClick={() => openBookingModal(b, 'approved')}
                                className="text-xs font-bold text-nile hover:underline mr-2"
                              >
                                Edit Price / Note
                              </button>
                            )}

                            {/* Delete Reservation button */}
                            <button
                              onClick={() => handleDeleteBooking(b.id)}
                              className="rounded-full p-2 text-muted hover:text-red-700 hover:bg-red-50 transition-colors"
                              title="Delete this reservation record"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  )
                })
              )}
            </div>
          </section>
        )}

        {/* VIEW 2: MANAGE TRIPS & ROUTES */}
        {mainView === 'trips' && (
          <section className="mt-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-2xl font-black text-ink">Trip Routes & Rates</h2>
                <p className="text-xs text-muted">
                  Add, edit, or upload photos for the routes displayed on the homepage.
                </p>
              </div>

              <button
                type="button"
                onClick={handleOpenCreateTrip}
                className="pill-nile text-xs font-bold inline-flex items-center gap-2 shadow"
              >
                <Plus className="h-4 w-4" />
                <span>Add New Trip</span>
              </button>
            </div>

            {/* Trips List */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {(destinations.length > 0 ? destinations : POPULAR_TRIPS).map((dest: any) => (
                <div
                  key={dest.id || dest.slug}
                  className="overflow-hidden rounded-3xl bg-white border border-ink/10 shadow-sm flex flex-col justify-between"
                >
                  <div className="relative h-48 w-full bg-ink/10">
                    <img
                      src={dest.image_url || dest.imageUrl}
                      alt={dest.name || dest.title}
                      className="h-full w-full object-cover"
                      loading="lazy"
                      decoding="async"
                      onError={(e) => {
                        // Fallback image if broken URL
                        ;(e.target as HTMLImageElement).src =
                          'https://images.unsplash.com/photo-1568322445389-f64ac2515020?auto=format&fit=crop&w=800&q=80'
                      }}
                    />
                    <span className="absolute top-3 left-3 rounded-full bg-nile px-3 py-1 text-[11px] font-bold text-white shadow">
                      {dest.badge || 'Popular'}
                    </span>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="text-lg font-bold text-ink">{dest.name || dest.title}</h3>
                      <p className="text-xs text-muted mt-1 line-clamp-2">{dest.description}</p>
                      <p className="mt-3 text-xs font-bold text-nile">
                        {dest.pickup_default || dest.pickup || 'Luxor'} → {dest.dropoff_default || dest.dropoff || 'Destination'}
                      </p>
                    </div>

                    <div className="mt-5 pt-3 border-t border-ink/10 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] uppercase text-muted font-bold block">Rate</span>
                        <span className="text-xl font-black text-ink">{dest.est_price_egp} EGP</span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEditTrip(dest)}
                          className="rounded-full bg-sand p-2 text-ink hover:bg-nile hover:text-white transition-colors"
                          title="Edit Route"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        {dest.id && (
                          <button
                            type="button"
                            onClick={() => handleDeleteTrip(dest.id)}
                            className="rounded-full bg-sand p-2 text-red-600 hover:bg-red-600 hover:text-white transition-colors"
                            title="Delete Route"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* VIEW 3: DRIVER PROFILE & PHOTO */}
        {mainView === 'profile' && (
          <section className="mt-6 max-w-3xl">
            <div className="rounded-3xl bg-white p-6 sm:p-10 shadow-md border border-ink/10">
              <div className="flex items-center gap-3 pb-6 border-b border-ink/10">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-nile text-white shadow-md">
                  <User className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-ink">Captain Mostafa Profile & Photo</h2>
                  <p className="text-xs text-muted">
                    Upload your photo directly from your computer and update your public bio.
                  </p>
                </div>
              </div>

              <form onSubmit={handleSaveProfile} className="mt-6 space-y-6">
                {/* Image Upload Component for Driver Photo */}
                <ImageUpload
                  label="Upload Driver Portrait Photo"
                  currentUrl={profilePhoto}
                  folder="driver"
                  onImageUploaded={(url) => setProfilePhoto(url)}
                />

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1.5">
                      Driver Name
                    </label>
                    <input
                      required
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      className="field"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1.5">
                      Professional Title
                    </label>
                    <input
                      required
                      value={profileTitle}
                      onChange={(e) => setProfileTitle(e.target.value)}
                      className="field"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1.5">
                      WhatsApp Phone Number (with Country Code)
                    </label>
                    <input
                      required
                      value={profilePhone}
                      onChange={(e) => setProfilePhone(e.target.value)}
                      placeholder="201000000000"
                      className="field"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1.5">
                      Experience Years
                    </label>
                    <input
                      type="number"
                      required
                      value={profileExp}
                      onChange={(e) => setProfileExp(Number(e.target.value))}
                      className="field"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1.5">
                    Vehicle Model & Features
                  </label>
                  <input
                    value={profileCar}
                    onChange={(e) => setProfileCar(e.target.value)}
                    placeholder="e.g. Modern Toyota Hiace Minivan · High Output A/C · Bottled Water"
                    className="field"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1.5">
                    Welcome Message to Tourists (Bio)
                  </label>
                  <textarea
                    rows={4}
                    value={profileBio}
                    onChange={(e) => setProfileBio(e.target.value)}
                    className="field text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="pill-nile inline-flex items-center gap-2 text-sm font-bold shadow-md"
                >
                  <Save className="h-4 w-4" />
                  <span>{saving ? 'Saving Profile…' : 'Save Profile Changes'}</span>
                </button>
              </form>
            </div>
          </section>
        )}

      </div>

      {/* MODAL 1: TRIP CREATE / EDIT MODAL */}
      {editingTrip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border border-ink/10">
            <div className="flex items-center justify-between pb-4 border-b border-ink/10">
              <h3 className="text-xl font-black text-ink">
                {isNewTrip ? 'Create New Trip Route' : 'Edit Trip Route'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingTrip(null)}
                className="p-1 rounded-full text-muted hover:bg-sand hover:text-ink"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTrip} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1">
                  Trip Title
                </label>
                <input
                  required
                  value={editingTrip.name || ''}
                  onChange={(e) => setEditingTrip({ ...editingTrip, name: e.target.value })}
                  placeholder="e.g. Luxor to Cairo Express"
                  className="field"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1">
                    Pickup Default
                  </label>
                  <input
                    value={editingTrip.pickup_default || 'Luxor'}
                    onChange={(e) => setEditingTrip({ ...editingTrip, pickup_default: e.target.value })}
                    className="field"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1">
                    Dropoff Destination
                  </label>
                  <input
                    value={editingTrip.dropoff_default || ''}
                    onChange={(e) => setEditingTrip({ ...editingTrip, dropoff_default: e.target.value })}
                    placeholder="e.g. Cairo Pyramids"
                    className="field"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1">
                    Price (EGP)
                  </label>
                  <input
                    type="number"
                    required
                    value={editingTrip.est_price_egp || ''}
                    onChange={(e) => setEditingTrip({ ...editingTrip, est_price_egp: Number(e.target.value) })}
                    className="field"
                  />
                  {rates && Number(editingTrip.est_price_egp) > 0 && (
                    <p className="mt-1 text-xs text-muted">
                      about{' '}
                      {formatPrice(convert(Number(editingTrip.est_price_egp), 'USD', rates), 'USD')} /{' '}
                      {formatPrice(convert(Number(editingTrip.est_price_egp), 'EUR', rates), 'EUR')}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1">
                    Badge (e.g. Top Rated, Intercity)
                  </label>
                  <input
                    value={editingTrip.badge || 'Popular'}
                    onChange={(e) => setEditingTrip({ ...editingTrip, badge: e.target.value })}
                    className="field"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1">
                    Duration
                  </label>
                  <input
                    value={editingTrip.duration || 'Full Day'}
                    onChange={(e) => setEditingTrip({ ...editingTrip, duration: e.target.value })}
                    className="field"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1">
                    Distance
                  </label>
                  <input
                    value={editingTrip.distance || 'Scenic Highway'}
                    onChange={(e) => setEditingTrip({ ...editingTrip, distance: e.target.value })}
                    className="field"
                  />
                </div>
              </div>

              {/* Upload Image Component for Trip */}
              <ImageUpload
                label="Trip Cover Photo (Upload or Change)"
                currentUrl={editingTrip.image_url}
                folder="trips"
                onImageUploaded={(url) => setEditingTrip({ ...editingTrip, image_url: url })}
              />

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1">
                  Trip Description
                </label>
                <textarea
                  rows={2}
                  value={editingTrip.description || ''}
                  onChange={(e) => setEditingTrip({ ...editingTrip, description: e.target.value })}
                  className="field text-sm"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-ink/10">
                <button
                  type="button"
                  onClick={() => setEditingTrip(null)}
                  className="pill-white text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="pill-nile text-xs"
                >
                  {saving ? 'Saving…' : 'Save Trip to Website'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: BOOKING DECISION MODAL */}
      {activeBooking && modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-lg overflow-hidden rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border border-ink/10">
            <div className="flex items-start justify-between pb-4 border-b border-ink/10">
              <div>
                <span
                  className={`inline-block rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
                    modalMode === 'approved' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                  }`}
                >
                  {modalMode === 'approved' ? 'Approve & Confirm Ride' : 'Decline Booking'}
                </span>
                <h3 className="mt-2 text-2xl font-black text-ink">
                  {modalMode === 'approved' ? 'Confirm Details with Tourist' : 'Decline Request'}
                </h3>
                <p className="text-xs text-muted mt-0.5">
                  Guest: <strong>{activeBooking.guest_name}</strong> · {activeBooking.pickup_location} → {activeBooking.dropoff_location}
                </p>
              </div>

              <button
                type="button"
                onClick={closeBookingModal}
                className="rounded-full p-1.5 text-muted hover:bg-sand hover:text-ink transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-6 space-y-4">
              {modalMode === 'approved' && (
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1">
                    Final Cash Price (EGP)
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      required
                      value={finalPrice}
                      onChange={(e) => setFinalPrice(e.target.value)}
                      placeholder="e.g. 1200"
                      className="field text-lg font-black pl-4 pr-16"
                    />
                    <span className="absolute right-4 top-3 text-sm font-bold text-muted">EGP</span>
                  </div>
                  {rates && Number(finalPrice) > 0 && (
                    <p className="mt-1 text-xs text-muted">
                      about {formatPrice(convert(Number(finalPrice), 'USD', rates), 'USD')} /{' '}
                      {formatPrice(convert(Number(finalPrice), 'EUR', rates), 'EUR')}
                    </p>
                  )}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1">
                  Message / WhatsApp Note to Tourist
                </label>
                <textarea
                  rows={3}
                  value={driverNote}
                  onChange={(e) => setDriverNote(e.target.value)}
                  className="field text-sm"
                  placeholder="Type a greeting or instructions for the tourist..."
                />
              </div>

              <div>
                <span className="text-[11px] font-bold text-muted uppercase tracking-wider block mb-1.5">
                  Quick Message Templates
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {modalMode === 'approved' ? (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setDriverNote(
                            `Hello ${activeBooking.guest_name}! Captain Mostafa here. Your trip is approved! I will wait for you at ${activeBooking.pickup_location} on ${new Date(activeBooking.pickup_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}. Total: ${finalPrice || activeBooking.est_price_egp} EGP cash.`
                          )
                        }
                        className="rounded-lg bg-sand/70 px-2.5 py-1 text-[11px] font-semibold text-ink hover:bg-sand"
                      >
                        Standard confirmation
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDriverNote(
                            `Confirmed! Clean AC van and cold water ready. Please let me know your hotel room number or WhatsApp when ready.`
                          )
                        }
                        className="rounded-lg bg-sand/70 px-2.5 py-1 text-[11px] font-semibold text-ink hover:bg-sand"
                      >
                        Hotel meetup details
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDriverNote(
                            `Confirmed! I will be waiting at arrivals holding a greeting sign with your name: "${activeBooking.guest_name}".`
                          )
                        }
                        className="rounded-lg bg-sand/70 px-2.5 py-1 text-[11px] font-semibold text-ink hover:bg-sand"
                      >
                        Airport sign greeting
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setDriverNote('Unfortunately I am already booked on this day and time. Wish you a great stay!')}
                      className="rounded-lg bg-sand/70 px-2.5 py-1 text-[11px] font-semibold text-ink hover:bg-sand"
                    >
                      Already booked
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-col sm:flex-row items-center justify-end gap-3 pt-4 border-t border-ink/10">
              <button
                type="button"
                onClick={closeBookingModal}
                disabled={saving}
                className="w-full sm:w-auto rounded-full border border-ink/20 px-5 py-2.5 text-xs font-bold text-ink hover:bg-sand"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => handleConfirmDecision(false)}
                className={`w-full sm:w-auto rounded-full px-5 py-2.5 text-xs font-bold text-white transition-all ${
                  modalMode === 'approved' ? 'bg-ink hover:bg-nile' : 'bg-red-700 hover:bg-red-800'
                }`}
              >
                {saving ? 'Saving…' : modalMode === 'approved' ? 'Confirm Approval' : 'Confirm Decline'}
              </button>

              {modalMode === 'approved' && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleConfirmDecision(true)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full bg-[#25D366] px-5 py-2.5 text-xs font-bold text-white shadow-md hover:bg-emerald-600 transition-all"
                >
                  <MessageCircle className="h-4 w-4 fill-white" />
                  <span>Approve & WhatsApp</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
