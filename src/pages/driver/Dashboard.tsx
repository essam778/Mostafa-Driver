import { useCallback, useEffect, useState, FormEvent } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import type { User } from '@supabase/supabase-js'
import { supabase, Booking, Destination } from '../../lib/supabase'
import { STATIC_TRIPS } from '../../data/trips'
import {
  validateRouteEditorInput,
  normalizeWhatsAppPhone,
  detectBookingRiskSignals,
  normalizeDestinationPromoFields,
} from '../../lib/validation'
import { getCountryInfo } from '../../lib/analytics'
import { useI18n } from '../../context/I18nContext'
import CustomSelect, { SelectOption } from '../../components/ui/CustomSelect'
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
  ShieldCheck,
  TrendingUp,
  LayoutDashboard,
  Compass,
  Bell,
  BellRing,
  Volume2,
  VolumeX,
  RefreshCw,
  ExternalLink,
  ChevronRight,
  ShieldAlert,
  Star,
  MessageSquareQuote,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Settings,
  Mail,
  Menu,
  Camera,
  Upload,
  Loader2,
  Plane,
  Sparkles,
  Activity,
  Globe,
  Database,
  AlertTriangle,
  Archive,
  Inbox,
} from 'lucide-react'
import { autoTranslateRoute } from '../../lib/translateRoute'
import { translateRouteWithGemini } from '../../lib/geminiTranslate'
import { sendCustomerDecisionEmail } from '../../lib/email'
import { makeSlug } from '../../lib/slug'

interface CustomWindow extends Window {
  webkitAudioContext?: typeof AudioContext
}

// Web Audio API chime generator for real-time order alerts
function playBookingChime() {
  try {
    const AudioContextClass = window.AudioContext || (window as CustomWindow).webkitAudioContext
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
    // Audio autoplay restrictions before first user gesture
  }
}

function sendBrowserNotification(title: string, body: string) {
  try {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, {
        body,
        icon: '/logo.webp',
        tag: 'submarina-booking',
      })
    }
    if ('vibrate' in navigator) {
      navigator.vibrate([250, 100, 250])
    }
  } catch {
    // Notification error
  }
}

// Clean visual badge rendering of structured booking metadata
function renderBookingBadgesAndNotes(b: Booking) {
  const rawNotes = b.notes?.trim() || ''
  const isServerPriced = b.price_usd != null && Number(b.price_usd) > 0

  // 1. Server-side priced booking (create_booking): ALWAYS use real columns for badges
  if (isServerPriced) {
    const badges: { text: string; color: string }[] = []

    if (b.vehicle_type) {
      badges.push({
        text: `Vehicle: ${b.vehicle_type.toUpperCase()}`,
        color: 'bg-blue-50 text-blue-800 border-blue-200 font-bold',
      })
    }

    if (b.trip_type) {
      const isRound = b.trip_type.toLowerCase().includes('round')
      badges.push({
        text: `Trip: ${b.trip_type.toUpperCase()}`,
        color: isRound
          ? 'bg-purple-50 text-purple-800 border-purple-200 font-bold'
          : 'bg-slate-100 text-slate-700 border-slate-200 font-semibold',
      })
    }

    badges.push({
      text: `Total: $${b.price_usd} USD`,
      color: 'bg-emerald-50 text-emerald-800 border-emerald-200 font-bold',
    })

    // If notes has legacy bracket format, extract only the guest-notes part (never bracket values)
    let guestText = rawNotes
    if (rawNotes.startsWith('[Vehicle:')) {
      const match = rawNotes.match(/^\[(.*?)\](?:\s*•?\s*Guest notes:\s*(.*))?$/s)
      guestText = match?.[2]?.trim() || ''
    }

    return (
      <div className="mt-2.5 space-y-1.5 w-full">
        <div className="flex flex-wrap items-center gap-1.5">
          {badges.map((badge, idx) => (
            <span
              key={idx}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] border ${badge.color}`}
            >
              {badge.text}
            </span>
          ))}
        </div>

        {guestText && (
          <div className="text-xs text-slate-700 bg-amber-50/70 border border-amber-200/80 rounded-xl p-2.5 flex items-start gap-1.5">
            <MessageCircle className="h-3.5 w-3.5 text-amber-700 shrink-0 mt-0.5" />
            <span>
              <strong className="text-amber-950 font-bold">Guest Notes:</strong> {guestText}
            </span>
          </div>
        )}
      </div>
    )
  }

  // 2. Legacy bookings (price_usd is null/0):
  // If notes starts with [Vehicle: ..., parse legacy brackets
  if (rawNotes.startsWith('[Vehicle:')) {
    const match = rawNotes.match(/^\[(.*?)\](?:\s*•?\s*Guest notes:\s*(.*))?$/s)
    if (match) {
      const parts = match[1].split('|').map((p) => p.trim())
      const guestText = match[2]?.trim()

      return (
        <div className="mt-2.5 space-y-1.5 w-full">
          <div className="flex flex-wrap items-center gap-1.5">
            {parts.map((p, idx) => {
              let badgeColor = 'bg-slate-100 text-slate-700 border-slate-200'
              const lower = p.toLowerCase()
              if (lower.includes('hiace') || lower.includes('luxury') || lower.includes('sedan') || lower.includes('vehicle')) {
                badgeColor = 'bg-blue-50 text-blue-800 border-blue-200 font-bold'
              } else if (lower.includes('round-trip')) {
                badgeColor = 'bg-purple-50 text-purple-800 border-purple-200 font-bold'
              } else if (lower.includes('meet & greet')) {
                badgeColor = 'bg-amber-50 text-amber-900 border-amber-300 font-semibold'
              } else if (lower.includes('total') || lower.includes('usd')) {
                badgeColor = 'bg-emerald-50 text-emerald-800 border-emerald-200 font-bold'
              }
              return (
                <span
                  key={idx}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] border ${badgeColor}`}
                >
                  {p}
                </span>
              )
            })}
          </div>

          {guestText && (
            <div className="text-xs text-slate-700 bg-amber-50/70 border border-amber-200/80 rounded-xl p-2.5 flex items-start gap-1.5">
              <MessageCircle className="h-3.5 w-3.5 text-amber-700 shrink-0 mt-0.5" />
              <span>
                <strong className="text-amber-950 font-bold">Guest Notes:</strong> {guestText}
              </span>
            </div>
          )}
        </div>
      )
    }
  }

  // Fallback: columns only when they carry real info, plus guest text
  const badges: { text: string; color: string }[] = []

  if (b.vehicle_type) {
    badges.push({
      text: `Vehicle: ${b.vehicle_type.toUpperCase()}`,
      color: 'bg-blue-50 text-blue-800 border-blue-200 font-bold',
    })
  }

  if (b.trip_type) {
    const isRound = b.trip_type.toLowerCase().includes('round')
    badges.push({
      text: `Trip: ${b.trip_type.toUpperCase()}`,
      color: isRound
        ? 'bg-purple-50 text-purple-800 border-purple-200 font-bold'
        : 'bg-slate-100 text-slate-700 border-slate-200 font-semibold',
    })
  }

  const hasBadges = badges.length > 0
  const hasNotes = Boolean(rawNotes)

  if (!hasBadges && !hasNotes) return null

  return (
    <div className="mt-2.5 space-y-1.5 w-full">
      {hasBadges && (
        <div className="flex flex-wrap items-center gap-1.5">
          {badges.map((badge, idx) => (
            <span
              key={idx}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] border ${badge.color}`}
            >
              {badge.text}
            </span>
          ))}
        </div>
      )}

      {hasNotes && (
        <div className="text-xs text-slate-700 bg-amber-50/70 border border-amber-200/80 rounded-xl p-2.5 flex items-start gap-1.5">
          <MessageCircle className="h-3.5 w-3.5 text-amber-700 shrink-0 mt-0.5" />
          <span>
            <strong className="text-amber-950 font-bold">Guest Notes:</strong> {rawNotes}
          </span>
        </div>
      )}
    </div>
  )
}

// Robust price resolution: checks positive database rates, then parsed metadata
function extractBookingPrice(
  b: {
    pickup_location?: string
    dropoff_location?: string
    final_price_egp?: number | null
    est_price_usd?: number | null
    est_price_egp?: number | null
    price_usd?: number | null
    notes?: string | null
    destination_id?: string | null
  },
  dbDestinations?: Destination[]
): number {
  // 1. final_price_egp: already decided by the driver (legacy column that holds USD)
  if (b.final_price_egp != null && Number(b.final_price_egp) > 0) return Number(b.final_price_egp)

  // 2. price_usd: computed on the server if > 0
  if (b.price_usd != null && Number(b.price_usd) > 0) return Number(b.price_usd)

  // 3. Existing legacy fallbacks: notes regex
  if (b.notes) {
    const match =
      b.notes.match(/Total:\s*\$([0-9]+(?:\.[0-9]+)?)\s*USD/i) ||
      b.notes.match(/\$([0-9]+(?:\.[0-9]+)?)\s*USD/i) ||
      b.notes.match(/Total:\s*([0-9]+(?:\.[0-9]+)?)/i)
    if (match && Number(match[1]) > 0) return Number(match[1])
  }

  // 4. Legacy estimate columns
  if (b.est_price_usd != null && Number(b.est_price_usd) > 0) return Number(b.est_price_usd)
  if (b.est_price_egp != null && Number(b.est_price_egp) > 0) return Number(b.est_price_egp)

  // 5. Destination lookup by ID
  if (b.destination_id && dbDestinations) {
    const dest = dbDestinations.find((d) => d.id === b.destination_id)
    if (dest) {
      const price = Number(dest.price_usd || dest.est_price_egp)
      if (price > 0) return price
    }
  }

  // 6. Fallback to match static trips if available
  if (b.pickup_location && b.dropoff_location) {
    const p = b.pickup_location.toLowerCase()
    const d = b.dropoff_location.toLowerCase()
    const found = STATIC_TRIPS.find(
      (st) =>
        (p.includes(st.pickup.toLowerCase().slice(0, 5)) && d.includes(st.dropoff.toLowerCase().slice(0, 5))) ||
        (d.includes(st.pickup.toLowerCase().slice(0, 5)) && p.includes(st.dropoff.toLowerCase().slice(0, 5)))
    )
    if (found) return found.sedanPrice.oneWay

    if (dbDestinations) {
      const dbFound = dbDestinations.find(
        (dest) =>
          dest.name.toLowerCase().includes(p.slice(0, 5)) &&
          dest.name.toLowerCase().includes(d.slice(0, 5))
      )
      if (dbFound) {
        const price = Number(dbFound.price_usd || dbFound.est_price_egp)
        if (price > 0) return price
      }
    }
  }
  return 0
}

export interface ReviewItem {
  id: string
  guest_name: string
  guest_country: string
  guest_flag: string
  trip_route: string
  rating: number
  review_text: string
  is_verified: boolean
  is_approved: boolean
  created_at: string
}

interface NewBookingAlert {
  guest: string
  route: string
  id?: string
  time: string
}

type DecisionType = 'approved' | 'rejected'
type ViewMode = 'dispatch' | 'routes' | 'gallery' | 'reviews' | 'analytics' | 'settings' | 'health'

const REVIEW_ROUTE_OPTIONS: SelectOption[] = [
  { value: 'Luxor ↔ Aswan', label: 'Luxor ↔ Aswan' },
  { value: 'Luxor ↔ Hurghada', label: 'Luxor ↔ Hurghada' },
  { value: 'Luxor ↔ Marsa Alam', label: 'Luxor ↔ Marsa Alam' },
  { value: 'Hurghada to Luxor Full-Day Excursion', label: 'Hurghada to Luxor Full-Day' },
  { value: 'Luxor Sunrise Hot Air Balloon', label: 'Hot Air Balloon' },
  { value: 'Airport Transfer VIP', label: 'Airport Transfer VIP' },
]

const REVIEW_RATING_OPTIONS: SelectOption<number>[] = [
  { value: 5, label: '⭐⭐⭐⭐⭐ (5 Stars)' },
  { value: 4, label: '⭐⭐⭐⭐ (4 Stars)' },
  { value: 3, label: '⭐⭐⭐ (3 Stars)' },
]

const EDIT_RATING_OPTIONS: SelectOption<number>[] = [
  { value: 5, label: '⭐⭐⭐⭐⭐ (5 Stars)' },
  { value: 4, label: '⭐⭐⭐⭐ (4 Stars)' },
  { value: 3, label: '⭐⭐⭐ (3 Stars)' },
  { value: 2, label: '⭐⭐ (2 Stars)' },
  { value: 1, label: '⭐ (1 Star)' },
]

const FLEET_TAG_OPTIONS: SelectOption[] = [
  { value: 'Executive Sedan', label: 'Executive Sedan' },
  { value: 'VIP Luxury Vehicle', label: 'VIP Luxury Vehicle' },
  { value: 'Modern Toyota HiAce Van', label: 'Modern Toyota HiAce Van' },
  { value: 'Ice-Cold AC & Cleanliness', label: 'Ice-Cold AC & Cleanliness' },
  { value: 'Licensed Tourism Chauffeur', label: 'Licensed Tourism Chauffeur' },
  { value: 'Airport Terminal Fleet', label: 'Airport Terminal Fleet' },
]

const TOURIST_TAG_OPTIONS: SelectOption[] = [
  { value: 'Meet & Greet VIP', label: 'Meet & Greet VIP' },
  { value: 'Happy Travelers', label: 'Happy Travelers' },
  { value: 'Airport Terminal Arrival', label: 'Airport Terminal Arrival' },
  { value: 'Private Temple Excursion', label: 'Private Temple Excursion' },
  { value: 'Family Egypt Journey', label: 'Family Egypt Journey' },
]

const ARCHIVE_MONTH_OPTIONS: SelectOption[] = (() => {
  const options: SelectOption[] = []
  const date = new Date()
  for (let i = 0; i < 24; i++) {
    const d = new Date(date.getFullYear(), date.getMonth() - i, 1)
    const yyyy = d.getFullYear()
    const mm = String(d.getMonth() + 1).padStart(2, '0')
    const value = `${yyyy}-${mm}`
    const label = d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    options.push({ value, label })
  }
  return options
})()

export default function Dashboard() {
  const nav = useNavigate()
  const { t } = useI18n()
  const [currentView, setCurrentView] = useState<ViewMode>('dispatch')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [adminUser, setAdminUser] = useState<User | null>(null)
  const [rows, setRows] = useState<Booking[]>([])
  const [destinations, setDestinations] = useState<Destination[]>([])
  const [galleryPhotos, setGalleryPhotos] = useState<Destination[]>([])
  const [reviews, setReviews] = useState<ReviewItem[]>([])
  const [err, setErr] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [loading, setLoading] = useState(true)
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null)
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>(() => {
    return typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'default'
  })
  const [newBookingAlert, setNewBookingAlert] = useState<NewBookingAlert | null>(null)

  // Dispatch Mode & Monthly Archive
  const [dispatchMode, setDispatchMode] = useState<'active' | 'archive'>('active')
  const [archiveMonth, setArchiveMonth] = useState<string>(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  })
  const [archiveRows, setArchiveRows] = useState<Booking[] | null>(null)
  const [archiveLoading, setArchiveLoading] = useState(false)

  // Visitor Analytics & System Health Telemetry
  const [siteVisits, setSiteVisits] = useState<{ id: string; country_code: string; page_path: string; device_type: string; created_at: string }[]>([])
  const [clientErrorLogs, setClientErrorLogs] = useState<{ id: string; message: string; stack: string | null; page_path: string | null; user_agent: string | null; created_at: string }[]>([])
  const [dbLatencyMs, setDbLatencyMs] = useState<number | null>(null)
  const [testingPing, setTestingPing] = useState(false)
  const [retryingEmailToken, setRetryingEmailToken] = useState<string | null>(null)
  const [clearingLogs, setClearingLogs] = useState(false)

  // Booking filtering
  const [activeTab, setActiveTab] = useState<'pending' | 'approved' | 'rejected' | 'cancelled' | 'all'>('pending')
  const [search, setSearch] = useState('')

  // Reviews filtering & modals
  const [reviewFilter, setReviewFilter] = useState<'all' | 'approved' | 'pending'>('all')
  const [editingReview, setEditingReview] = useState<ReviewItem | null>(null)
  const [newReviewModal, setNewReviewModal] = useState(false)
  const [newReviewData, setNewReviewData] = useState({
    guest_name: '',
    guest_country: 'United States',
    guest_flag: '🇺🇸',
    trip_route: 'Luxor ↔ Aswan',
    rating: 5,
    review_text: '',
  })

  // Booking Decision Modal
  const [activeBooking, setActiveBooking] = useState<Booking | null>(null)
  const [modalMode, setModalMode] = useState<DecisionType | null>(null)
  const [finalPrice, setFinalPrice] = useState<string>('')
  const [driverNote, setDriverNote] = useState<string>('')
  const [saving, setSaving] = useState(false)
  const [modalErr, setModalErr] = useState('')

  // Route Editor Modal
  const [editingTrip, setEditingTrip] = useState<Partial<Destination> | null>(null)
  const [originalTrip, setOriginalTrip] = useState<Partial<Destination> | null>(null)
  const [isNewTrip, setIsNewTrip] = useState(false)
  const [sedanEnabled, setSedanEnabled] = useState(true)
  const [luxuryEnabled, setLuxuryEnabled] = useState(false)
  const [hiaceEnabled, setHiaceEnabled] = useState(false)
  const [perPersonEnabled, setPerPersonEnabled] = useState(false)
  const [translating, setTranslating] = useState(false)
  const [translationToast, setTranslationToast] = useState<string | null>(null)

  // Tourist & Cars Gallery Photos Modal
  const [newGalleryModal, setNewGalleryModal] = useState(false)
  const [editingGalleryPhoto, setEditingGalleryPhoto] = useState<Destination | null>(null)
  const [newGalleryData, setNewGalleryData] = useState<{
    title: string
    tag: string
    image_url: string
    section: 'tourists' | 'fleet'
  }>({
    title: '',
    tag: 'Meet & Greet VIP',
    image_url: '',
    section: 'tourists',
  })
  const [galleryFilter, setGalleryFilter] = useState<'all' | 'tourists' | 'fleet'>('all')

  // Platform & Dispatch Settings
  const [driverEmailSetting, setDriverEmailSetting] = useState('')
  const [driverPhoneSetting, setDriverPhoneSetting] = useState('+201010846281')
  const [savingSettings, setSavingSettings] = useState(false)

  const loadData = useCallback(async () => {
    // Strict Auth Verification
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) {
      setIsAuthorized(false)
      nav('/login?redirect=/admin', { replace: true })
      return
    }

    setAdminUser(session.user)

    const { data: ok, error: rpcErr } = await supabase.rpc('is_driver')
    if (rpcErr || !ok) {
      setIsAuthorized(false)
      setErr('Access denied. This dashboard is strictly reserved for Submarina Trips administrators.')
      setLoading(false)
      return
    }

    setIsAuthorized(true)

    const queryErrors: string[] = []

    // Load Bookings (Bounded to 250 most recent records to prevent unbounded memory growth)
    const { data: bData, error: bErr } = await supabase
      .from('bookings')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(250)

    if (bErr) {
      queryErrors.push(`Bookings: ${bErr.message}`)
    } else {
      setRows(bData || [])
    }

    // Load Driver Profile Settings (Phone and Notification Email)
    const { data: pData, error: pErr } = await supabase
      .from('driver_profile')
      .select('id,name,title,photo_url,bio,phone,experience_years,car_model,rating,reviews_count,is_available,updated_at')
      .limit(1)
      .maybeSingle()
    if (pErr) {
      queryErrors.push(`Profile: ${pErr.message}`)
    } else if (pData) {
      if (pData.phone) setDriverPhoneSetting(pData.phone)
    }

    try {
      const { data: emailData, error: emailErr } = await supabase.rpc('get_driver_notification_email')
      if (emailErr) {
        console.warn('[Dashboard] Could not load driver notification email via RPC')
        setDriverEmailSetting('')
      } else if (typeof emailData === 'string' && emailData.trim()) {
        setDriverEmailSetting(emailData.trim())
      } else {
        setDriverEmailSetting('')
      }
    } catch {
      console.warn('[Dashboard] Exception loading driver notification email via RPC')
      setDriverEmailSetting('')
    }

    // Load Custom Destinations/Routes and Gallery Photos from DB
    const { data: dData, error: dErr } = await supabase
      .from('destinations')
      .select('*')
      .order('name')
    if (dErr) {
      queryErrors.push(`Routes: ${dErr.message}`)
    } else if (dData) {
      const gallery = dData.filter((d) => d.slug?.startsWith('tourist-photo-') || d.slug?.startsWith('fleet-photo-'))
      const routes = dData.filter((d) => !d.slug?.startsWith('tourist-photo-') && !d.slug?.startsWith('fleet-photo-'))
      setGalleryPhotos(gallery)
      setDestinations(routes)
    }

    // Load All Reviews
    const { data: rData, error: rErr } = await supabase
      .from('reviews')
      .select('*')
      .order('created_at', { ascending: false })
    if (rErr) {
      queryErrors.push(`Reviews: ${rErr.message}`)
    } else if (rData) {
      setReviews(rData)
    }

    // Measure DB Ping Latency
    try {
      const pStart = performance.now()
      const { error: pingErr } = await supabase.from('bookings').select('id', { count: 'exact', head: true }).limit(1)
      const pEnd = performance.now()
      if (!pingErr) {
        setDbLatencyMs(Math.round(pEnd - pStart))
      }
    } catch {
      // ignore ping error
    }

    // Load Visitor Analytics (Graceful if table not yet migrated)
    try {
      const { data: vData } = await supabase
        .from('site_visits')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(500)
      if (vData) setSiteVisits(vData)
    } catch {
      // table may not exist yet
    }

    // Load Client Error Logs (Graceful if table not yet migrated)
    try {
      const { data: errData } = await supabase
        .from('client_error_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100)
      if (errData) setClientErrorLogs(errData)
    } catch {
      // table may not exist yet
    }

    if (queryErrors.length > 0) {
      setErr(queryErrors.join(' | '))
    } else {
      setErr('')
    }

    setLoading(false)
  }, [nav])

  const testDbPing = useCallback(async () => {
    setTestingPing(true)
    const start = performance.now()
    try {
      const { error } = await supabase.from('bookings').select('id', { count: 'exact', head: true }).limit(1)
      const end = performance.now()
      if (!error) {
        setDbLatencyMs(Math.round(end - start))
      } else {
        setDbLatencyMs(-1)
      }
    } catch {
      setDbLatencyMs(-1)
    } finally {
      setTestingPing(false)
    }
  }, [])

  const loadArchiveBookings = useCallback(async (monthStr: string) => {
    setArchiveLoading(true)
    try {
      const [year, month] = monthStr.split('-').map(Number)
      const startIso = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0)).toISOString()
      const endIso = new Date(Date.UTC(year, month, 1, 0, 0, 0)).toISOString()

      const { data, error } = await supabase
        .from('bookings')
        .select('*')
        .gte('pickup_at', startIso)
        .lt('pickup_at', endIso)
        .order('pickup_at', { ascending: false })

      if (!error && data) {
        setArchiveRows(data)
      } else {
        setArchiveRows(rows.filter((b) => (b.pickup_at || b.created_at || '').startsWith(monthStr)))
      }
    } catch {
      setArchiveRows(rows.filter((b) => (b.pickup_at || b.created_at || '').startsWith(monthStr)))
    } finally {
      setArchiveLoading(false)
    }
  }, [rows])

  const handleRetryNotify = async (booking: Booking) => {
    const token = booking.public_token || booking.id
    setRetryingEmailToken(token)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const { error } = await supabase.functions.invoke('booking-notify', {
        body: { token },
        headers: session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : undefined,
      })
      if (error) {
        alert(`Email notification dispatch failed: ${error.message}`)
      } else {
        showNotification(`Driver notification email sent successfully for ${booking.guest_name}!`)
        await loadData()
      }
    } catch (notifyErr: unknown) {
      const msg = notifyErr instanceof Error ? notifyErr.message : 'Unknown error'
      alert(`Failed to dispatch notification: ${msg}`)
    } finally {
      setRetryingEmailToken(null)
    }
  }

  const handleClearClientLogs = async () => {
    if (!window.confirm('Are you sure you want to clear all client error logs?')) return
    setClearingLogs(true)
    try {
      const { error } = await supabase
        .from('client_error_logs')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000')
      if (error) {
        alert(`Could not clear logs: ${error.message}`)
      } else {
        setClientErrorLogs([])
        showNotification('Client error telemetry cleared.')
      }
    } catch (clearErr: unknown) {
      const msg = clearErr instanceof Error ? clearErr.message : 'Unknown error'
      alert(`Error clearing logs: ${msg}`)
    } finally {
      setClearingLogs(false)
    }
  }

  useEffect(() => {
    loadData()

    // Realtime Supabase Subscription
    const ch = supabase
      .channel('admin-dispatch-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, (payload) => {
        if (payload.eventType === 'INSERT') {
          if (soundEnabled) playBookingChime()
          const newRow = payload.new as Partial<Booking>
          const guest = newRow?.guest_name || 'A traveler'
          const route = `${newRow?.pickup_location || 'Luxor'} → ${newRow?.dropoff_location || 'Destination'}`
          sendBrowserNotification('🚕 New Submarina Ride Request!', `${guest}: ${route}`)
          setNewBookingAlert({ guest, route, id: newRow?.id, time: new Date().toLocaleTimeString() })
        } else if (payload.eventType === 'UPDATE') {
          const updatedRow = payload.new as Partial<Booking>
          const oldRow = payload.old as Partial<Booking>
          if (updatedRow?.status === 'cancelled' && oldRow?.status !== 'cancelled') {
            if (soundEnabled) playBookingChime()
            const guest = updatedRow?.guest_name || 'A traveler'
            const route = `${updatedRow?.pickup_location || 'Luxor'} → ${updatedRow?.dropoff_location || 'Destination'}`
            sendBrowserNotification('❌ Booking Cancelled by Customer', `${guest}: ${route}`)
          }
        }
        loadData()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'destinations' }, loadData)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reviews' }, loadData)
      .subscribe()

    return () => {
      supabase.removeChannel(ch)
    }
  }, [loadData, soundEnabled])

  function showNotification(msg: string) {
    setSuccessMsg(msg)
    setTimeout(() => setSuccessMsg(''), 4000)
  }

  const handleRequestNotifications = async () => {
    if ('Notification' in window) {
      const p = await Notification.requestPermission()
      setNotificationPermission(p)
      if (p === 'granted') {
        sendBrowserNotification('Notifications Active', 'You will receive real-time alerts for new Submarina Trips bookings.')
        showNotification('Browser notifications enabled successfully!')
      }
    }
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    nav('/login')
  }

  // Booking Modal handlers
  function openBookingModal(b: Booking, mode: DecisionType) {
    setActiveBooking(b)
    setModalMode(mode)
    setModalErr('')
    const resolvedPrice = extractBookingPrice(b, destinations)
    setFinalPrice(resolvedPrice > 0 ? String(resolvedPrice) : '')
    setDriverNote(
      mode === 'approved'
        ? `Hello ${b.guest_name}! Your private journey with Submarina Trips has been confirmed.${
            resolvedPrice > 0 ? ` Fixed cash rate: $${resolvedPrice} USD on drop-off.` : ''
          } Our executive chauffeur will meet you at ${b.pickup_location}.`
        : 'Unfortunately we cannot accommodate this trip schedule at this time.'
    )
  }

  function closeBookingModal() {
    setActiveBooking(null)
    setModalMode(null)
    setFinalPrice('')
    setDriverNote('')
    setModalErr('')
  }

  async function handleConfirmDecision(openWhatsApp = false) {
    if (!activeBooking || !modalMode) return

    // 1. Validate price when approving
    if (modalMode === 'approved') {
      const trimmedPrice = finalPrice.trim()
      const numPrice = Number(trimmedPrice)
      if (!trimmedPrice || isNaN(numPrice) || numPrice <= 0) {
        setModalErr('Please enter a valid cash price greater than $0 USD.')
        return
      }
      if (!Number.isInteger(numPrice)) {
        setModalErr('Price must be a whole dollar amount (no decimals).')
        return
      }
    }

    setSaving(true)
    setErr('')
    setModalErr('')

    const parsedPrice = modalMode === 'approved' ? Number(finalPrice.trim()) : null

    // Call official RPC decide_booking
    const { error: rpcErr } = await supabase.rpc('decide_booking', {
      p_id: activeBooking.id,
      p_decision: modalMode,
      p_final_price: parsedPrice,
      p_note: driverNote.trim() || null,
    })

    if (rpcErr) {
      setSaving(false)
      const errMsg = rpcErr.message || 'Failed to update booking status. Please try again.'
      setModalErr(errMsg)
      setErr(errMsg)
      return
    }

    setSaving(false)

    if (openWhatsApp && activeBooking.guest_phone) {
      const cleanPhone = normalizeWhatsAppPhone(activeBooking.guest_phone)
      const msg = encodeURIComponent(
        driverNote.trim() ||
          `Hello ${activeBooking.guest_name}! Submarina Trips has confirmed your trip from ${activeBooking.pickup_location} to ${activeBooking.dropoff_location}. Total: $${parsedPrice} USD.`
      )
      window.open(`https://wa.me/${cleanPhone}?text=${msg}`, '_blank')
    }

    // Capture booking values before closing modal
    const bookingToken = activeBooking.public_token
    const guestName = activeBooking.guest_name

    closeBookingModal()
    loadData()

    // Notify customer via email if guest_email exists on the booking
    let emailFeedback = ''
    if (bookingToken) {
      try {
        const emailResult = await sendCustomerDecisionEmail(bookingToken)
        if (emailResult === 'sent') {
          emailFeedback = 'Confirmation email sent to customer.'
        } else if (emailResult === 'skipped_no_email') {
          emailFeedback = 'No customer email on file, contact the customer on WhatsApp.'
        } else if (emailResult === 'already_sent') {
          emailFeedback = 'Customer was already emailed for this status.'
        } else {
          emailFeedback = 'Email delivery failed, please contact customer on WhatsApp.'
        }
      } catch (err) {
        if (import.meta.env.DEV) {
          console.error('[Dashboard] Error sending customer decision email:', err)
        }
        emailFeedback = 'Email delivery failed, please contact customer on WhatsApp.'
      }
    } else {
      emailFeedback = 'No customer email on file, contact the customer on WhatsApp.'
    }

    showNotification(
      modalMode === 'approved'
        ? `Trip for ${guestName} confirmed at $${parsedPrice || 0} USD! ${emailFeedback}`
        : `Reservation for ${guestName} declined. ${emailFeedback}`
    )
  }

  async function handleDeleteBooking(id: string) {
    if (!window.confirm('Delete this booking record permanently?')) return
    const { error } = await supabase.rpc('delete_booking', { p_id: id })
    if (error) {
      setErr(error.message)
    } else {
      showNotification('Booking deleted.')
      loadData()
    }
  }

  // Route / Destination management
  function handleOpenCreateTrip() {
    setErr('')
    setOriginalTrip(null)
    setEditingTrip({
      name: '',
      slug: '',
      pickup_default: 'Luxor',
      dropoff_default: '',
      description: '',
      est_price_egp: null,
      price_usd: null,
      luxury_price_usd: null,
      hiace_price_usd: null,
      roundtrip_price_usd: null,
      luxury_roundtrip_price_usd: null,
      hiace_roundtrip_price_usd: null,
      per_person_price_usd: null,
      allow_roundtrip: false,
      duration: '3.5 - 4 hrs',
      distance: '235 km',
      badge: 'Popular Route',
      category: 'intercity',
      image_url: 'https://images.unsplash.com/photo-1506197603052-3cc9c3a201bd?auto=format&fit=crop&w=800&q=75',
      is_active: true,
      original_price_usd: null,
      discount_percent: null,
      discount_badge: null,
    })
    setSedanEnabled(true)
    setLuxuryEnabled(false)
    setHiaceEnabled(false)
    setPerPersonEnabled(false)
    setIsNewTrip(true)
  }

  function handleOpenEditTrip(dest: Destination) {
    setErr('')
    setOriginalTrip({
      name: dest.name,
      description: dest.description,
      pickup_default: dest.pickup_default,
      dropoff_default: dest.dropoff_default,
      translations: dest.translations,
    })

    const isPerPerson = dest.per_person_price_usd != null && Number(dest.per_person_price_usd) > 0
    const hasSedan = dest.price_usd != null && Number(dest.price_usd) > 0
    const hasLuxury = dest.luxury_price_usd != null && Number(dest.luxury_price_usd) > 0
    const hasHiace = dest.hiace_price_usd != null && Number(dest.hiace_price_usd) > 0

    setEditingTrip({
      ...dest,
      category: dest.category || 'intercity',
      price_usd: dest.price_usd ?? null,
      roundtrip_price_usd: dest.roundtrip_price_usd ?? null,
      luxury_price_usd: dest.luxury_price_usd ?? null,
      luxury_roundtrip_price_usd: dest.luxury_roundtrip_price_usd ?? null,
      hiace_price_usd: dest.hiace_price_usd ?? null,
      hiace_roundtrip_price_usd: dest.hiace_roundtrip_price_usd ?? null,
      per_person_price_usd: dest.per_person_price_usd ?? null,
    })

    if (isPerPerson) {
      setPerPersonEnabled(true)
      setSedanEnabled(false)
      setLuxuryEnabled(false)
      setHiaceEnabled(false)
    } else {
      setPerPersonEnabled(false)
      setSedanEnabled(hasSedan || (!hasLuxury && !hasHiace))
      setLuxuryEnabled(hasLuxury)
      setHiaceEnabled(hasHiace)
    }

    setIsNewTrip(false)
  }

  function handleOpenEditStaticTrip(tr: typeof STATIC_TRIPS[0]) {
    setErr('')
    const override = destinations.find((d) => d.slug === tr.id)
    if (override) {
      handleOpenEditTrip(override)
      return
    }

    setOriginalTrip({
      name: tr.title,
      description: tr.description,
      pickup_default: tr.pickup,
      dropoff_default: tr.dropoff,
      translations: undefined,
    })

    const isPerPerson = Boolean(tr.isPerPerson)
    const hasSedan = Boolean(tr.sedanPrice?.oneWay)
    const hasLuxury = Boolean(tr.luxuryPrice?.oneWay)
    const hasHiace = Boolean(tr.hiacePrice?.oneWay)

    setEditingTrip({
      name: tr.title,
      slug: tr.id,
      pickup_default: tr.pickup,
      dropoff_default: tr.dropoff,
      description: tr.description,
      est_price_egp: isPerPerson ? (tr.perPersonRate ?? null) : tr.sedanPrice.oneWay,
      price_usd: !isPerPerson && hasSedan ? tr.sedanPrice.oneWay : null,
      roundtrip_price_usd: !isPerPerson && tr.allowRoundTrip && tr.sedanPrice.roundTrip ? tr.sedanPrice.roundTrip : null,
      luxury_price_usd: !isPerPerson && hasLuxury ? (tr.luxuryPrice?.oneWay ?? null) : null,
      luxury_roundtrip_price_usd: !isPerPerson && tr.allowRoundTrip && tr.luxuryPrice?.roundTrip ? tr.luxuryPrice.roundTrip : null,
      hiace_price_usd: !isPerPerson && hasHiace ? (tr.hiacePrice?.oneWay ?? null) : null,
      hiace_roundtrip_price_usd: !isPerPerson && tr.allowRoundTrip && tr.hiacePrice?.roundTrip ? tr.hiacePrice.roundTrip : null,
      per_person_price_usd: isPerPerson ? (tr.perPersonRate ?? null) : null,
      allow_roundtrip: tr.allowRoundTrip ?? true,
      duration: tr.duration,
      distance: tr.distance || '',
      badge: tr.badge || (tr.category === 'excursion' ? 'VIP Excursion' : 'Popular Route'),
      category: tr.category,
      image_url: tr.imageUrl,
      is_active: true,
      original_price_usd: null,
      discount_percent: null,
      discount_badge: null,
    })

    if (isPerPerson) {
      setPerPersonEnabled(true)
      setSedanEnabled(false)
      setLuxuryEnabled(false)
      setHiaceEnabled(false)
    } else {
      setPerPersonEnabled(false)
      setSedanEnabled(hasSedan)
      setLuxuryEnabled(hasLuxury)
      setHiaceEnabled(hasHiace)
    }

    setIsNewTrip(false)
  }

  async function handleResetStaticTrip(slug: string) {
    if (!window.confirm('Reset this card to original static defaults? All custom photos and edits for this card will be removed.')) return
    const { error } = await supabase.from('destinations').delete().eq('slug', slug)
    if (error) {
      setErr(error.message)
    } else {
      showNotification('Route reset to original defaults.')
      loadData()
    }
  }

  async function handleAiRetranslate() {
    if (!editingTrip || !editingTrip.name?.trim()) {
      setErr('Please enter a route name first before re-translating.')
      return
    }
    setTranslating(true)
    setErr('')
    const aiTranslations = await translateRouteWithGemini({
      name: editingTrip.name || '',
      pickup: editingTrip.pickup_default || '',
      dropoff: editingTrip.dropoff_default || '',
      duration: editingTrip.duration || undefined,
      description: editingTrip.description || undefined,
      badge: editingTrip.badge || undefined,
    })

    if (aiTranslations) {
      setEditingTrip((prev) =>
        prev ? { ...prev, translations: { ...(prev.translations || {}), ...aiTranslations } } : null
      )
      setTranslating(false)
      setTranslationToast('Successfully generated fresh AI translations for all 6 languages!')
      setTimeout(() => setTranslationToast(null), 4000)
    } else {
      const fallback = autoTranslateRoute({
        name: editingTrip.name || '',
        pickup: editingTrip.pickup_default || '',
        dropoff: editingTrip.dropoff_default || '',
        duration: editingTrip.duration || undefined,
        description: editingTrip.description || undefined,
        badge: editingTrip.badge || undefined,
        category: (editingTrip.category as any) || 'intercity',
      })
      setEditingTrip((prev) =>
        prev ? { ...prev, translations: { ...(prev.translations || {}), ...fallback } } : null
      )
      setTranslating(false)
      setTranslationToast('AI service unavailable; generated draft translations locally.')
      setTimeout(() => setTranslationToast(null), 4000)
    }
  }

  async function handleSaveTrip(e: FormEvent) {
    e.preventDefault()
    if (!editingTrip) return

    // Pre-network validation helper
    function isValidPrice(val: unknown): boolean {
      if (val === null || val === undefined || val === '') return false
      const num = Number(val)
      return !isNaN(num) && Number.isInteger(num) && num >= 1
    }

    if (!editingTrip.name || !editingTrip.name.trim()) {
      setErr('Please enter a route name.')
      return
    }

    const promoResult = normalizeDestinationPromoFields({
      original_price_usd: editingTrip.original_price_usd,
      discount_percent: editingTrip.discount_percent,
      discount_badge: editingTrip.discount_badge,
    })
    if (!promoResult.valid) {
      setErr(
        promoResult.field === 'original_price_usd'
          ? t('admin.errOriginalPricePositive')
          : t('admin.errDiscountPercentRange')
      )
      return
    }

    // Spec S4: Validate changed fields against schema bounds
    const valRes = validateRouteEditorInput(
      {
        name: editingTrip.name,
        description: editingTrip.description,
        duration: editingTrip.duration,
        distance: editingTrip.distance,
        badge: editingTrip.badge,
        pickup_default: editingTrip.pickup_default,
        dropoff_default: editingTrip.dropoff_default,
        image_url: editingTrip.image_url,
      },
      originalTrip
        ? {
            name: originalTrip.name,
            description: originalTrip.description,
            duration: originalTrip.duration,
            distance: originalTrip.distance,
            badge: originalTrip.badge,
            pickup_default: originalTrip.pickup_default,
            dropoff_default: originalTrip.dropoff_default,
            image_url: originalTrip.image_url,
          }
        : null
    )
    if (!valRes.valid) {
      setErr(valRes.error || 'Invalid route details.')
      return
    }

    if (perPersonEnabled) {
      if (editingTrip.per_person_price_usd == null || editingTrip.per_person_price_usd === ('' as any)) {
        setErr('Price per person is required when "Priced per person" is enabled.')
        return
      }
      if (!isValidPrice(editingTrip.per_person_price_usd)) {
        setErr('Price per person must be a whole dollar amount of at least $1 USD (no decimals).')
        return
      }
    } else {
      // (a) at least one vehicle available
      if (!sedanEnabled && !luxuryEnabled && !hiaceEnabled) {
        setErr('Please enable at least one vehicle class or select "Priced per person".')
        return
      }

      // (b) & (c) validate prices for each enabled vehicle
      if (sedanEnabled) {
        if (editingTrip.price_usd == null || editingTrip.price_usd === ('' as any)) {
          setErr('Sedan one-way price is required when Sedan is enabled.')
          return
        }
        if (!isValidPrice(editingTrip.price_usd)) {
          setErr('Sedan one-way price must be a whole dollar amount of at least $1 USD (no decimals).')
          return
        }
        if (editingTrip.roundtrip_price_usd != null && editingTrip.roundtrip_price_usd !== ('' as any)) {
          if (!isValidPrice(editingTrip.roundtrip_price_usd)) {
            setErr('Sedan round-trip price must be a whole dollar amount of at least $1 USD (no decimals).')
            return
          }
        }
      }

      if (luxuryEnabled) {
        if (editingTrip.luxury_price_usd == null || editingTrip.luxury_price_usd === ('' as any)) {
          setErr('VIP Luxury one-way price is required when VIP Luxury is enabled.')
          return
        }
        if (!isValidPrice(editingTrip.luxury_price_usd)) {
          setErr('VIP Luxury one-way price must be a whole dollar amount of at least $1 USD (no decimals).')
          return
        }
        if (editingTrip.luxury_roundtrip_price_usd != null && editingTrip.luxury_roundtrip_price_usd !== ('' as any)) {
          if (!isValidPrice(editingTrip.luxury_roundtrip_price_usd)) {
            setErr('VIP Luxury round-trip price must be a whole dollar amount of at least $1 USD (no decimals).')
            return
          }
        }
      }

      if (hiaceEnabled) {
        if (editingTrip.hiace_price_usd == null || editingTrip.hiace_price_usd === ('' as any)) {
          setErr('HiAce Van one-way price is required when HiAce Van is enabled.')
          return
        }
        if (!isValidPrice(editingTrip.hiace_price_usd)) {
          setErr('HiAce Van one-way price must be a whole dollar amount of at least $1 USD (no decimals).')
          return
        }
        if (editingTrip.hiace_roundtrip_price_usd != null && editingTrip.hiace_roundtrip_price_usd !== ('' as any)) {
          if (!isValidPrice(editingTrip.hiace_roundtrip_price_usd)) {
            setErr('HiAce Van round-trip price must be a whole dollar amount of at least $1 USD (no decimals).')
            return
          }
        }
      }
    }

    setSaving(true)
    setErr('')

    const existingSlugs = destinations.map((d) => d.slug).filter((s): s is string => Boolean(s))
    const targetSlug = isNewTrip
      ? makeSlug(editingTrip.name || '', existingSlugs)
      : (editingTrip.slug || makeSlug(editingTrip.name || '', existingSlugs))

    let priceUsd: number | null = null
    let roundtripPriceUsd: number | null = null
    let luxuryPriceUsd: number | null = null
    let luxuryRoundtripPriceUsd: number | null = null
    let hiacePriceUsd: number | null = null
    let hiaceRoundtripPriceUsd: number | null = null
    let perPersonPriceUsd: number | null = null

    if (perPersonEnabled) {
      perPersonPriceUsd = Number(editingTrip.per_person_price_usd)
    } else {
      if (sedanEnabled) {
        priceUsd = Number(editingTrip.price_usd)
        roundtripPriceUsd =
          editingTrip.roundtrip_price_usd != null && editingTrip.roundtrip_price_usd !== ('' as any)
            ? Number(editingTrip.roundtrip_price_usd)
            : null
      }
      if (luxuryEnabled) {
        luxuryPriceUsd = Number(editingTrip.luxury_price_usd)
        luxuryRoundtripPriceUsd =
          editingTrip.luxury_roundtrip_price_usd != null && editingTrip.luxury_roundtrip_price_usd !== ('' as any)
            ? Number(editingTrip.luxury_roundtrip_price_usd)
            : null
      }
      if (hiaceEnabled) {
        hiacePriceUsd = Number(editingTrip.hiace_price_usd)
        hiaceRoundtripPriceUsd =
          editingTrip.hiace_roundtrip_price_usd != null && editingTrip.hiace_roundtrip_price_usd !== ('' as any)
            ? Number(editingTrip.hiace_roundtrip_price_usd)
            : null
      }
    }

    // Legacy mirror: allow_roundtrip is true if ANY round-trip price is set, else false
    const allowRt = roundtripPriceUsd != null || luxuryRoundtripPriceUsd != null || hiaceRoundtripPriceUsd != null

    // Legacy mirror: est_price_egp holds USD "from price" (lowest available one-way or per-person)
    let lowestPrice = 0
    if (perPersonEnabled) {
      lowestPrice = perPersonPriceUsd || 0
    } else {
      const oneWayPrices = [priceUsd, luxuryPriceUsd, hiacePriceUsd].filter((p): p is number => p != null && p > 0)
      lowestPrice = oneWayPrices.length > 0 ? Math.min(...oneWayPrices) : 0
    }

    // Translations payload logic:
    // The DB 'translations' column overrides static translations in src/data/tripTranslations.ts.
    // - New custom routes (not matching STATIC_TRIPS): auto-generate multi-language translations.
    // - Routes with existing DB translations: preserve them; only regenerate/merge if core text fields changed.
    // - Routes matching a STATIC_TRIPS id with no DB translations: omit 'translations' key so curated translations apply.
    let translationsPayload: any = undefined
    const isStaticSlug = STATIC_TRIPS.some((st) => st.id === targetSlug || st.slug === targetSlug)
    const hasDbTranslations = Boolean(
      editingTrip.translations && Object.keys(editingTrip.translations).length > 0
    )

    if (isNewTrip && !isStaticSlug) {
      const ai = await translateRouteWithGemini({
        name: editingTrip.name || '',
        pickup: editingTrip.pickup_default || '',
        dropoff: editingTrip.dropoff_default || '',
        duration: editingTrip.duration || undefined,
        description: editingTrip.description || undefined,
        badge: editingTrip.badge || undefined,
      })
      translationsPayload = ai || autoTranslateRoute({
        name: editingTrip.name || '',
        pickup: editingTrip.pickup_default || '',
        dropoff: editingTrip.dropoff_default || '',
        duration: editingTrip.duration || undefined,
        description: editingTrip.description || undefined,
        badge: editingTrip.badge || undefined,
        category: (editingTrip.category as any) || 'intercity',
      })
    } else if (hasDbTranslations) {
      const textChanged =
        (editingTrip.name || '') !== (originalTrip?.name || '') ||
        (editingTrip.description || '') !== (originalTrip?.description || '') ||
        (editingTrip.pickup_default || '') !== (originalTrip?.pickup_default || '') ||
        (editingTrip.dropoff_default || '') !== (originalTrip?.dropoff_default || '')

      if (textChanged) {
        const ai = await translateRouteWithGemini({
          name: editingTrip.name || '',
          pickup: editingTrip.pickup_default || '',
          dropoff: editingTrip.dropoff_default || '',
          duration: editingTrip.duration || undefined,
          description: editingTrip.description || undefined,
          badge: editingTrip.badge || undefined,
        })
        const auto = ai || autoTranslateRoute({
          name: editingTrip.name || '',
          pickup: editingTrip.pickup_default || '',
          dropoff: editingTrip.dropoff_default || '',
          duration: editingTrip.duration || undefined,
          description: editingTrip.description || undefined,
          badge: editingTrip.badge || undefined,
          category: (editingTrip.category as any) || 'intercity',
        })
        // Fresh auto-translations take precedence over old translations for updated fields, while preserving other properties
        translationsPayload = {
          ...(editingTrip.translations || {}),
          ...auto,
        }
      } else {
        translationsPayload = editingTrip.translations
      }
    } else if (!isStaticSlug) {
      const ai = await translateRouteWithGemini({
        name: editingTrip.name || '',
        pickup: editingTrip.pickup_default || '',
        dropoff: editingTrip.dropoff_default || '',
        duration: editingTrip.duration || undefined,
        description: editingTrip.description || undefined,
        badge: editingTrip.badge || undefined,
      })
      translationsPayload = ai || autoTranslateRoute({
        name: editingTrip.name || '',
        pickup: editingTrip.pickup_default || '',
        dropoff: editingTrip.dropoff_default || '',
        duration: editingTrip.duration || undefined,
        description: editingTrip.description || undefined,
        badge: editingTrip.badge || undefined,
        category: (editingTrip.category as any) || 'intercity',
      })
    }

    const payload: Record<string, any> = {
      name: editingTrip.name,
      slug: targetSlug,
      pickup_default: editingTrip.pickup_default || 'Luxor',
      dropoff_default: editingTrip.dropoff_default,
      description: editingTrip.description,
      est_price_egp: lowestPrice, // legacy "from price" mirror holding USD
      price_usd: priceUsd,
      roundtrip_price_usd: roundtripPriceUsd,
      luxury_price_usd: luxuryPriceUsd,
      luxury_roundtrip_price_usd: luxuryRoundtripPriceUsd,
      hiace_price_usd: hiacePriceUsd,
      hiace_roundtrip_price_usd: hiaceRoundtripPriceUsd,
      per_person_price_usd: perPersonPriceUsd,
      allow_roundtrip: allowRt,
      image_url: editingTrip.image_url,
      duration: editingTrip.duration,
      distance: editingTrip.distance,
      badge: editingTrip.badge,
      category: editingTrip.category || 'intercity',
      is_active: editingTrip.is_active ?? true,
      ...promoResult.value,
    }

    if (translationsPayload !== undefined) {
      payload.translations = translationsPayload
    }

    const existing = destinations.find((d) => (editingTrip.id && d.id === editingTrip.id) || d.slug === targetSlug)

    const saveResult = await (isNewTrip
      ? supabase.from('destinations').insert([payload])
      : existing?.id
      ? supabase.from('destinations').update(payload).eq('id', existing.id)
      : supabase.from('destinations').insert([payload]))

    if (saveResult.error) {
      setErr(saveResult.error.message)
      setSaving(false)
      return
    }

    showNotification(`Route "${payload.name}" published with instant multi-language translation!`)
    setSaving(false)
    setEditingTrip(null)
    setOriginalTrip(null)
    setErr('')
    loadData()
  }

  // Gallery Photos Handlers
  function handleOpenCreateGallery(section: 'tourists' | 'fleet' = 'tourists') {
    setEditingGalleryPhoto(null)
    setNewGalleryData({
      title: '',
      tag: section === 'fleet' ? 'Executive Sedan' : 'Meet & Greet VIP',
      image_url: '',
      section,
    })
    setNewGalleryModal(true)
  }

  function handleOpenEditGallery(item: Destination) {
    setEditingGalleryPhoto(item)
    const isFleet = item.slug?.startsWith('fleet-photo-')
    setNewGalleryData({
      title: item.name || '',
      tag: item.badge || (isFleet ? 'Executive Fleet' : 'VIP Chauffeur & Excursion'),
      image_url: item.image_url || '',
      section: isFleet ? 'fleet' : 'tourists',
    })
    setNewGalleryModal(true)
  }

  async function handleSaveGalleryPhoto(e: FormEvent) {
    e.preventDefault()
    if (!newGalleryData.image_url) {
      setErr('Please upload or provide a photo for the gallery.')
      return
    }
    setSaving(true)
    setErr('')

    const isFleet = newGalleryData.section === 'fleet'
    const prefix = isFleet ? 'fleet-photo-' : 'tourist-photo-'

    if (editingGalleryPhoto?.id) {
      const targetSlug = editingGalleryPhoto.slug?.startsWith(prefix)
        ? editingGalleryPhoto.slug
        : `${prefix}${Date.now()}`

      const { error } = await supabase
        .from('destinations')
        .update({
          name: newGalleryData.title.trim() || (isFleet ? 'Submarina Modern Fleet' : 'Submarina Trips Experience'),
          slug: targetSlug,
          badge: newGalleryData.tag.trim() || (isFleet ? 'Executive Fleet' : 'Meet & Greet VIP'),
          image_url: newGalleryData.image_url,
          description: newGalleryData.title.trim() || (isFleet ? 'Modern air-conditioned vehicle' : 'Happy travelers enjoying Luxor & Egypt private tours'),
        })
        .eq('id', editingGalleryPhoto.id)

      setSaving(false)
      if (error) {
        setErr(error.message)
      } else {
        showNotification(isFleet ? 'Fleet vehicle photo updated in database!' : 'Tourist photo updated in database!')
        setNewGalleryModal(false)
        setEditingGalleryPhoto(null)
        setNewGalleryData({ title: '', tag: 'Meet & Greet VIP', image_url: '', section: 'tourists' })
        loadData()
      }
    } else {
      const uniqueSlug = `${prefix}${Date.now()}`
      const { error } = await supabase.from('destinations').insert([
        {
          name: newGalleryData.title.trim() || (isFleet ? 'Submarina Modern Fleet' : 'Submarina Trips Experience'),
          slug: uniqueSlug,
          badge: newGalleryData.tag.trim() || (isFleet ? 'Executive Fleet' : 'Meet & Greet VIP'),
          image_url: newGalleryData.image_url,
          description: newGalleryData.title.trim() || (isFleet ? 'Modern air-conditioned vehicle' : 'Happy travelers enjoying Luxor & Egypt private tours'),
          is_active: true,
        },
      ])
      setSaving(false)
      if (error) {
        setErr(error.message)
      } else {
        showNotification(isFleet ? 'Fleet photo added to Cars section!' : 'Tourist photo added to Travelers section!')
        setNewGalleryModal(false)
        setEditingGalleryPhoto(null)
        setNewGalleryData({ title: '', tag: 'Meet & Greet VIP', image_url: '', section: 'tourists' })
        loadData()
      }
    }
  }

  async function handleDeleteGalleryPhoto(id: string) {
    if (!window.confirm('Delete this tourist photo from gallery?')) return
    const { error } = await supabase.from('destinations').delete().eq('id', id)
    if (error) {
      setErr(error.message)
    } else {
      showNotification('Photo removed from gallery.')
      loadData()
    }
  }

  // Platform Settings Handlers
  async function handleSaveSettings(e: FormEvent) {
    e.preventDefault()
    setSavingSettings(true)
    setErr('')

    const { data: prof } = await supabase.from('driver_profile').select('id').limit(1).maybeSingle()
    let error
    if (prof?.id) {
      const updateData: Record<string, string> = {
        phone: driverPhoneSetting.trim(),
      }
      if (driverEmailSetting.trim()) {
        updateData.email = driverEmailSetting.trim()
      }
      const res = await supabase.from('driver_profile').update(updateData).eq('id', prof.id)
      error = res.error
    } else {
      const insertData: Record<string, string> = {
        phone: driverPhoneSetting.trim(),
        name: 'Submarina Trips Dispatch',
      }
      if (driverEmailSetting.trim()) {
        insertData.email = driverEmailSetting.trim()
      }
      const res = await supabase.from('driver_profile').insert([insertData])
      error = res.error
    }

    setSavingSettings(false)
    if (error) {
      setErr(error.message)
    } else {
      showNotification('Platform & Dispatch settings updated successfully!')
    }
  }

  async function handleDeleteTrip(id: string) {
    const target = destinations.find((d) => d.id === id)
    const isStatic = target?.slug && STATIC_TRIPS.some((st) => st.id === target.slug || st.slug === target.slug)
    if (isStatic) {
      setErr('Routes from the curated static catalog cannot be deleted. You can hide this route using the "Visible on website" toggle.')
      return
    }
    const routeName = target?.name || 'this route'
    if (!window.confirm(`Are you sure you want to permanently delete "${routeName}"?`)) return
    const { error } = await supabase.from('destinations').delete().eq('id', id)
    if (error) setErr(error.message)
    else {
      showNotification(`Route "${routeName}" deleted.`)
      setEditingTrip(null)
      setOriginalTrip(null)
      loadData()
    }
  }

  // Reviews management handlers
  async function handleToggleReviewApproval(review: ReviewItem) {
    const nextStatus = !review.is_approved
    const { error } = await supabase
      .from('reviews')
      .update({ is_approved: nextStatus })
      .eq('id', review.id)
    if (error) {
      setErr(error.message)
    } else {
      showNotification(`Review marked as ${nextStatus ? 'Approved & Published' : 'Hidden / Unapproved'}`)
      loadData()
    }
  }

  async function handleSaveReview(e: FormEvent) {
    e.preventDefault()
    if (!editingReview) return
    setSaving(true)
    const { error } = await supabase
      .from('reviews')
      .update({
        guest_name: editingReview.guest_name,
        guest_country: editingReview.guest_country,
        rating: editingReview.rating,
        trip_route: editingReview.trip_route,
        review_text: editingReview.review_text,
        is_approved: editingReview.is_approved,
      })
      .eq('id', editingReview.id)
    setSaving(false)
    if (error) {
      setErr(error.message)
    } else {
      showNotification('Review updated successfully!')
      setEditingReview(null)
      loadData()
    }
  }

  async function handleDeleteReview(id: string) {
    if (!window.confirm('Are you sure you want to delete this review permanently?')) return
    const { error } = await supabase.from('reviews').delete().eq('id', id)
    if (error) {
      setErr(error.message)
    } else {
      showNotification('Review deleted successfully.')
      loadData()
    }
  }

  async function handleCreateTestReview(e: FormEvent) {
    e.preventDefault()
    if (!newReviewData.guest_name || !newReviewData.review_text) return
    setSaving(true)
    const { error } = await supabase.from('reviews').insert([
      {
        guest_name: newReviewData.guest_name,
        guest_country: newReviewData.guest_country,
        guest_flag: newReviewData.guest_flag || '🇺🇸',
        trip_route: newReviewData.trip_route,
        rating: Number(newReviewData.rating),
        review_text: newReviewData.review_text,
        is_verified: true,
        is_approved: true,
      },
    ])
    setSaving(false)
    if (error) {
      setErr(error.message)
    } else {
      showNotification('Test review added and published successfully!')
      setNewReviewModal(false)
      setNewReviewData({
        guest_name: '',
        guest_country: 'United States',
        guest_flag: '🇺🇸',
        trip_route: 'Luxor ↔ Aswan',
        rating: 5,
        review_text: '',
      })
      loadData()
    }
  }

  // Active / Upcoming vs Monthly Archive Data Resolution
  const archiveData = archiveRows ?? rows.filter((b) => (b.pickup_at || b.created_at || '').startsWith(archiveMonth))
  const archiveSummary = {
    total: archiveData.length,
    approved: archiveData.filter((b) => b.status === 'approved').length,
    cancelled: archiveData.filter((b) => b.status === 'cancelled').length,
    revenue: archiveData
      .filter((b) => b.status === 'approved')
      .reduce((sum, b) => sum + extractBookingPrice(b, destinations), 0),
  }

  const oneDayAgoIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  const displaySourceBookings = dispatchMode === 'archive'
    ? archiveData
    : rows.filter((b) => {
        if (b.status === 'pending') return true
        if (b.status === 'approved') {
          return !b.pickup_at || b.pickup_at >= oneDayAgoIso || (b.created_at && b.created_at >= oneDayAgoIso)
        }
        if (b.status === 'cancelled') {
          return (b.created_at && b.created_at >= oneDayAgoIso) || (b.pickup_at && b.pickup_at >= oneDayAgoIso)
        }
        return (b.created_at && b.created_at >= oneDayAgoIso)
      })

  // Filter Bookings
  const filteredBookings = displaySourceBookings.filter((b) => {
    if (activeTab !== 'all' && b.status !== activeTab) return false
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return (
      b.guest_name?.toLowerCase().includes(q) ||
      b.guest_phone?.toLowerCase().includes(q) ||
      b.pickup_location?.toLowerCase().includes(q) ||
      b.dropoff_location?.toLowerCase().includes(q)
    )
  })

  // Filter Reviews
  const filteredReviews = reviews.filter((r) => {
    if (reviewFilter === 'approved') return r.is_approved
    if (reviewFilter === 'pending') return !r.is_approved
    return true
  })

  // Stats Calculations
  const pendingCount = rows.filter((r) => r.status === 'pending').length
  const approvedCount = rows.filter((r) => r.status === 'approved').length
  const rejectedCount = rows.filter((r) => r.status === 'rejected').length
  const cancelledCount = rows.filter((r) => r.status === 'cancelled').length
  const totalUSDRevenue = rows
    .filter((r) => r.status === 'approved')
    .reduce((sum, r) => sum + extractBookingPrice(r, destinations), 0)

  const approvedReviewsCount = reviews.filter((r) => r.is_approved).length
  const pendingReviewsCount = reviews.filter((r) => !r.is_approved).length

  if (loading) {
    return (
      <div className="min-h-screen w-full max-w-full overflow-x-hidden flex flex-col lg:flex-row bg-slate-50 text-slate-800 antialiased font-sans animate-pulse">
        {/* Sidebar Skeleton (hidden on mobile, visible on desktop) */}
        <aside className="hidden lg:flex w-64 border-r border-slate-200 bg-white flex-col justify-between shrink-0 p-5 space-y-6">
          <div className="space-y-4">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
              <div className="size-9 rounded-xl bg-slate-200" />
              <div className="space-y-1.5 flex-1">
                <div className="h-4 w-28 bg-slate-200 rounded" />
                <div className="h-3 w-16 bg-slate-100 rounded" />
              </div>
            </div>
            <div className="space-y-2 pt-2">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-9 w-full bg-slate-100 rounded-xl" />
              ))}
            </div>
          </div>
          <div className="p-3 bg-slate-100 rounded-xl h-16" />
        </aside>

        {/* Main Content Area Skeleton */}
        <main className="flex-1 flex flex-col min-w-0">
          {/* Header Skeleton */}
          <div className="bg-white border-b border-slate-200 px-4 sm:px-8 py-4 flex items-center justify-between">
            <div className="space-y-2">
              <div className="h-6 w-48 bg-slate-200 rounded-lg" />
              <div className="h-3.5 w-64 bg-slate-100 rounded" />
            </div>
            <div className="flex items-center gap-2">
              <div className="h-9 w-9 bg-slate-200 rounded-xl" />
              <div className="h-9 w-24 bg-slate-200 rounded-xl" />
            </div>
          </div>

          {/* Body Skeleton */}
          <div className="p-4 sm:p-6 space-y-6 max-w-7xl">
            {/* 4 KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
                  <div className="h-3 w-20 bg-slate-200 rounded" />
                  <div className="h-7 w-16 bg-slate-200 rounded-lg" />
                </div>
              ))}
            </div>

            {/* Filter / Search Bar Skeleton */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="h-10 w-full sm:w-80 bg-slate-200 rounded-xl" />
              <div className="h-10 w-full sm:w-64 bg-slate-200 rounded-xl" />
            </div>

            {/* Booking Cards Skeleton */}
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-5 w-20 bg-slate-200 rounded-full" />
                      <div className="h-4 w-32 bg-slate-100 rounded" />
                    </div>
                    <div className="h-7 w-20 bg-slate-200 rounded-lg" />
                  </div>
                  <div className="space-y-2">
                    <div className="h-5 w-44 bg-slate-200 rounded" />
                    <div className="h-4 w-72 bg-slate-100 rounded" />
                  </div>
                  <div className="flex gap-2">
                    <div className="h-7 w-24 bg-slate-100 rounded-lg" />
                    <div className="h-7 w-24 bg-slate-100 rounded-lg" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </main>
      </div>
    )
  }

  if (isAuthorized === false) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 text-slate-800">
        <div className="max-w-md w-full rounded-3xl bg-white border border-red-200 p-8 text-center shadow-xl">
          <div className="size-16 rounded-2xl bg-red-50 border border-red-200 flex items-center justify-center mx-auto text-red-600 mb-4">
            <ShieldAlert className="h-8 w-8" />
          </div>
          <h2 className="text-2xl font-black tracking-tight text-slate-900">Admin Access Restricted</h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
            {err || 'Your account does not have administrator dispatch permissions for Submarina Trips.'}
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <Link
              to="/"
              className="w-full rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 py-2.5 text-xs font-bold transition-colors"
            >
              Return to Website
            </Link>
            <button
              onClick={handleSignOut}
              className="w-full rounded-xl bg-red-600 hover:bg-red-700 text-white py-2.5 text-xs font-bold transition-colors"
            >
              Sign In with Driver Account
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden flex flex-col lg:flex-row bg-slate-50 text-slate-800 antialiased font-sans" dir="ltr">
      {/* ========================================================================= */}
      {/* 1. LEFT SIDEBAR (STICKY ON DESKTOP, HIDDEN ON MOBILE) */}
      {/* ========================================================================= */}
      <aside className="hidden lg:flex w-64 border-r border-slate-200 bg-white flex-col justify-between shrink-0 shadow-sm sticky top-0 h-screen overflow-y-auto z-30">
        <div className="p-5 space-y-6">
          {/* Brand Logo & Name */}
          <div className="flex items-center gap-3 pb-4 border-b border-slate-200">
            <img src="/logo.webp" alt="Submarina Trips" className="h-9 w-auto object-contain shrink-0" />
            <div>
              <div className="text-sm font-black tracking-tight text-slate-900 flex items-center gap-1.5">
                <span>SUBMARINA</span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-nile/10 text-nile font-bold border border-nile/20">
                  DISPATCH
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium">Control Center v3.0</p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1.5">
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 px-3">
              Fleet Management
            </span>

            <button
              type="button"
              onClick={() => setCurrentView('dispatch')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                currentView === 'dispatch'
                  ? 'bg-nile text-white font-black shadow-md shadow-nile/20'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <LayoutDashboard className="h-4 w-4" />
                <span>Dispatch & Rides</span>
              </div>
              {pendingCount > 0 && (
                <span
                  className={`text-[10px] font-black px-1.5 py-0.5 rounded-md ${
                    currentView === 'dispatch' ? 'bg-white text-nile' : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {pendingCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setCurrentView('routes')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                currentView === 'routes'
                  ? 'bg-nile text-white font-black shadow-md shadow-nile/20'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Compass className="h-4 w-4" />
                <span>Routes & Fleet</span>
              </div>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-700">
                13
              </span>
            </button>

            <button
              type="button"
              onClick={() => setCurrentView('gallery')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                currentView === 'gallery'
                  ? 'bg-nile text-white font-black shadow-md shadow-nile/20'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Camera className="h-4 w-4" />
                <span>Tourists & Cars Photos</span>
              </div>
              {galleryPhotos.length > 0 && (
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-700">
                  {galleryPhotos.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setCurrentView('reviews')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                currentView === 'reviews'
                  ? 'bg-nile text-white font-black shadow-md shadow-nile/20'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <MessageSquareQuote className="h-4 w-4" />
                <span>Reviews & Testimonials</span>
              </div>
              {reviews.length > 0 && (
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-700">
                  {reviews.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setCurrentView('analytics')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                currentView === 'analytics'
                  ? 'bg-nile text-white font-black shadow-md shadow-nile/20'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <TrendingUp className="h-4 w-4" />
                <span>Analytics & Revenue</span>
              </div>
            </button>

            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 px-3 pt-3 block">
              Preferences
            </span>

            <button
              type="button"
              onClick={() => setCurrentView('settings')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                currentView === 'settings'
                  ? 'bg-nile text-white font-black shadow-md shadow-nile/20'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Settings className="h-4 w-4" />
                <span>Platform Settings</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setCurrentView('health')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                currentView === 'health'
                  ? 'bg-nile text-white font-black shadow-md shadow-nile/20'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Activity className="h-4 w-4" />
                <span>System Health</span>
              </div>
              {clientErrorLogs.length > 0 && (
                <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-rose-100 text-rose-800">
                  {clientErrorLogs.length}
                </span>
              )}
            </button>
          </nav>
        </div>

        {/* User Status and Quick Link */}
        <div className="p-4 border-t border-slate-200 bg-slate-50">
          <div className="flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900 truncate">
                {adminUser?.email?.split('@')[0] || 'Administrator'}
              </p>
              <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1">
                <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" /> Dispatch Online
              </span>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-red-50 text-slate-500 hover:text-red-600 transition-colors shrink-0 shadow-sm"
              title="Sign Out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
          <Link
            to="/"
            target="_blank"
            className="mt-3 flex items-center justify-center gap-1.5 w-full py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-[11px] font-semibold text-slate-700 transition-colors shadow-sm"
          >
            <span>Open Public Site</span>
            <ExternalLink className="h-3 w-3" />
          </Link>
        </div>
      </aside>

      {/* Mobile Top App Bar (Only visible < lg) */}
      <div className="lg:hidden sticky top-0 z-40 bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between shadow-xs">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            className="min-h-[44px] min-w-[44px] p-2.5 -ml-2 rounded-xl text-slate-700 hover:bg-slate-100 transition-colors flex items-center justify-center touch-manipulation"
            aria-label="Open Navigation Menu"
          >
            <Menu className="h-6 w-6" />
          </button>
          <div className="flex items-center gap-2">
            <img src="/logo.webp" alt="Submarina Trips" className="h-7 w-auto object-contain" />
            <span className="text-xs font-black tracking-tight text-slate-900">DISPATCH</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setSoundEnabled(!soundEnabled)
              if (!soundEnabled) playBookingChime()
            }}
            className={`min-h-[44px] min-w-[44px] p-2.5 rounded-xl border text-xs flex items-center justify-center touch-manipulation ${soundEnabled ? 'bg-amber-50 border-amber-200 text-amber-800' : 'bg-white border-slate-200 text-slate-400'}`}
          >
            {soundEnabled ? <Volume2 className="h-4 w-4 text-amber-600" /> : <VolumeX className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={loadData}
            className="min-h-[44px] min-w-[44px] p-2.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 shadow-xs flex items-center justify-center touch-manipulation"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Mobile Drawer Overlay Modal */}
      {mobileNavOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="relative w-72 max-w-[80vw] bg-white h-full shadow-2xl flex flex-col justify-between p-5 z-10 animate-in slide-in-from-left duration-200">
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                <div className="flex items-center gap-2.5">
                  <img src="/logo.webp" alt="Submarina" className="h-8 w-auto" />
                  <div>
                    <h3 className="text-sm font-black text-slate-900">SUBMARINA</h3>
                    <p className="text-[10px] text-slate-500 font-mono">Control Center v3.0</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setCurrentView('dispatch')
                    setMobileNavOpen(false)
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold ${
                    currentView === 'dispatch' ? 'bg-nile text-white font-black' : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <LayoutDashboard className="h-4 w-4" />
                    <span>Dispatch & Rides</span>
                  </div>
                  {pendingCount > 0 && (
                    <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800">
                      {pendingCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setCurrentView('routes')
                    setMobileNavOpen(false)
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold ${
                    currentView === 'routes' ? 'bg-nile text-white font-black' : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Compass className="h-4 w-4" />
                    <span>Routes & Fleet</span>
                  </div>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-700">13</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setCurrentView('gallery')
                    setMobileNavOpen(false)
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold ${
                    currentView === 'gallery' ? 'bg-nile text-white font-black' : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Camera className="h-4 w-4" />
                    <span>Tourists & Cars Photos</span>
                  </div>
                  {galleryPhotos.length > 0 && (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-700">
                      {galleryPhotos.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setCurrentView('reviews')
                    setMobileNavOpen(false)
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold ${
                    currentView === 'reviews' ? 'bg-nile text-white font-black' : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <MessageSquareQuote className="h-4 w-4" />
                    <span>Reviews & Moderation</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setCurrentView('analytics')
                    setMobileNavOpen(false)
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold ${
                    currentView === 'analytics' ? 'bg-nile text-white font-black' : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <TrendingUp className="h-4 w-4" />
                    <span>Analytics & Revenue</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setCurrentView('settings')
                    setMobileNavOpen(false)
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold ${
                    currentView === 'settings' ? 'bg-nile text-white font-black' : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Settings className="h-4 w-4" />
                    <span>Platform Settings</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setCurrentView('health')
                    setMobileNavOpen(false)
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold ${
                    currentView === 'health' ? 'bg-nile text-white font-black' : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Activity className="h-4 w-4" />
                    <span>System Health & Diagnostics</span>
                  </div>
                  {clientErrorLogs.length > 0 && (
                    <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-rose-100 text-rose-800">
                      {clientErrorLogs.length}
                    </span>
                  )}
                </button>
              </nav>
            </div>

            <div className="pt-4 border-t border-slate-200 space-y-2">
              <Link
                to="/"
                target="_blank"
                className="flex items-center justify-center gap-1.5 w-full py-2 rounded-xl bg-slate-100 text-xs font-bold text-slate-700"
              >
                <span>Open Public Site</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 text-xs font-bold"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. MAIN WORKSPACE AREA */}
      {/* ========================================================================= */}
      <main className="flex-1 flex flex-col min-w-0 w-full max-w-full overflow-x-hidden overflow-y-auto">
        {/* Top Control Header */}
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-md px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
          <div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
              {currentView === 'dispatch' && 'Live Dispatch & Reservations'}
              {currentView === 'routes' && 'Routes, Vehicles & Excursions'}
              {currentView === 'gallery' && 'Tourists & Cars Photo Gallery'}
              {currentView === 'reviews' && 'Reviews Moderation & Management'}
              {currentView === 'analytics' && 'Operational Revenue & Analytics'}
              {currentView === 'settings' && 'Platform & Dispatch Settings'}
              {currentView === 'health' && 'System Health & Diagnostic Monitor'}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {currentView === 'health'
                ? 'Supabase latency, unnotified booking recovery, spam monitor & client error logs'
                : 'Submarina Trips Dispatch Console · All rates fixed in USD ($)'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Audio chime toggle */}
            <button
              type="button"
              onClick={() => {
                setSoundEnabled(!soundEnabled)
                if (!soundEnabled) playBookingChime()
              }}
              className={`p-2 rounded-xl border text-xs font-bold transition-colors ${
                soundEnabled
                  ? 'bg-amber-50 border-amber-200 text-amber-800'
                  : 'bg-white border-slate-200 text-slate-400 hover:bg-slate-50'
              }`}
              title={soundEnabled ? 'Order Audio Chime: Enabled' : 'Order Audio Chime: Muted'}
            >
              {soundEnabled ? <Volume2 className="h-4 w-4 text-amber-600" /> : <VolumeX className="h-4 w-4" />}
            </button>

            {/* Browser notification button */}
            <button
              type="button"
              onClick={handleRequestNotifications}
              className={`p-2 rounded-xl border text-xs font-bold transition-colors ${
                notificationPermission === 'granted'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-white border-slate-200 text-slate-400 hover:bg-slate-50'
              }`}
              title={
                notificationPermission === 'granted'
                  ? 'Push Alerts: Active'
                  : 'Click to Enable Browser Notifications'
              }
            >
              {notificationPermission === 'granted' ? (
                <BellRing className="h-4 w-4 text-emerald-600" />
              ) : (
                <Bell className="h-4 w-4" />
              )}
            </button>

            {/* Refresh */}
            <button
              type="button"
              onClick={loadData}
              className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors shadow-sm"
              title="Refresh Data"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Global Notifications & Error Toasts */}
        {successMsg && (
          <div className="mx-6 mt-4 p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center justify-between shadow-sm animate-in fade-in">
            <span>✓ {successMsg}</span>
            <button onClick={() => setSuccessMsg('')} className="p-1 hover:text-emerald-700">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {err && (
          <div className="mx-6 mt-4 p-3 rounded-2xl bg-rose-50 border border-red-200 text-rose-900 text-xs font-bold flex items-center justify-between shadow-sm animate-in fade-in">
            <span>⚠ {err}</span>
            <button onClick={() => setErr('')} className="p-1 hover:text-rose-700">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {newBookingAlert && (
          <div className="mx-6 mt-4 p-3.5 rounded-2xl bg-amber-500/10 border-2 border-amber-400 text-amber-950 text-xs font-bold flex items-center justify-between shadow-md animate-in slide-in-from-top">
            <div className="flex items-center gap-2">
              <span className="flex h-2.5 w-2.5 rounded-full bg-amber-500 animate-ping" />
              <span>
                <strong>New Reservation Alert ({newBookingAlert.time}):</strong> {newBookingAlert.guest} ({newBookingAlert.route})
              </span>
            </div>
            <button onClick={() => setNewBookingAlert(null)} className="p-1 hover:text-amber-800">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Workspace Views */}
        <div className="p-3 sm:p-6 space-y-4 sm:space-y-6 min-w-0 max-w-full">
          {/* ========================================================================= */}
          {/* VIEW 1: DISPATCH & RIDES */}
          {/* ========================================================================= */}
          {currentView === 'dispatch' && (
            <div className="space-y-6">
              {/* Mode Switcher: Active / Upcoming vs Monthly Archive */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-white rounded-2xl border border-slate-200 shadow-xs">
                <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setDispatchMode('active')}
                    className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      dispatchMode === 'active'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Inbox className="h-3.5 w-3.5" />
                    <span>Active / Upcoming</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setDispatchMode('archive')
                      if (!archiveRows) loadArchiveBookings(archiveMonth)
                    }}
                    className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      dispatchMode === 'archive'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Archive className="h-3.5 w-3.5" />
                    <span>Monthly Archive</span>
                  </button>
                </div>

                {dispatchMode === 'archive' && (
                  <div className="w-full sm:w-56 shrink-0 flex items-center gap-2">
                    <div className="flex-1">
                      <CustomSelect
                        options={ARCHIVE_MONTH_OPTIONS}
                        value={archiveMonth}
                        onChange={(val) => {
                          setArchiveMonth(val)
                          loadArchiveBookings(val)
                        }}
                      />
                    </div>
                    {archiveLoading && <Loader2 className="h-4 w-4 animate-spin text-nile shrink-0" />}
                  </div>
                )}
              </div>

              {/* Monthly Archive Summary Bar when in archive mode */}
              {dispatchMode === 'archive' && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-amber-50/50 border border-amber-200/80 rounded-2xl p-4 shadow-xs">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Total Trips</span>
                    <span className="text-xl font-black text-slate-900">{archiveSummary.total}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-emerald-600 block">Confirmed</span>
                    <span className="text-xl font-black text-emerald-600">{archiveSummary.approved}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-rose-600 block">Cancelled</span>
                    <span className="text-xl font-black text-rose-600">{archiveSummary.cancelled}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-nile block">Total USD Revenue</span>
                    <span className="text-xl font-black text-slate-900">${archiveSummary.revenue}</span>
                  </div>
                </div>
              )}

              {/* Quick KPI Stat Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block">
                    Total Inquiries
                  </span>
                  <div className="mt-2 flex items-baseline justify-between">
                    <span className="text-2xl font-black text-slate-900">{rows.length}</span>
                    <span className="text-xs font-semibold text-slate-500">All-time</span>
                  </div>
                </div>

                <div
                  onClick={() => setActiveTab('pending')}
                  className="cursor-pointer rounded-2xl bg-white border border-slate-200 p-4 shadow-sm hover:border-amber-400 transition-colors"
                >
                  <span className="text-[10px] uppercase font-bold tracking-wider text-amber-600 block">
                    Pending Confirmation
                  </span>
                  <div className="mt-2 flex items-baseline justify-between">
                    <span className="text-2xl font-black text-amber-600">{pendingCount}</span>
                    <span className="text-xs font-semibold text-amber-700">Needs Response</span>
                  </div>
                </div>

                <div
                  onClick={() => setActiveTab('approved')}
                  className="cursor-pointer rounded-2xl bg-white border border-slate-200 p-4 shadow-sm hover:border-emerald-400 transition-colors"
                >
                  <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-600 block">
                    Confirmed Rides
                  </span>
                  <div className="mt-2 flex items-baseline justify-between">
                    <span className="text-2xl font-black text-emerald-600">{approvedCount}</span>
                    <span className="text-xs font-semibold text-emerald-700">Active</span>
                  </div>
                </div>

                <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-nile block">
                    Confirmed Volume
                  </span>
                  <div className="mt-2 flex items-baseline justify-between">
                    <span className="text-2xl font-black text-slate-900">${totalUSDRevenue}</span>
                    <span className="text-xs font-semibold text-slate-500">USD Cash</span>
                  </div>
                </div>
              </div>

              {/* Filters Bar & Search */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl w-full sm:w-auto border border-slate-200 overflow-x-auto no-scrollbar">
                  <button
                    type="button"
                    onClick={() => setActiveTab('pending')}
                    className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                      activeTab === 'pending'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Pending ({pendingCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('approved')}
                    className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                      activeTab === 'approved'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Confirmed ({approvedCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('rejected')}
                    className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                      activeTab === 'rejected'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Declined ({rejectedCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('cancelled')}
                    className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                      activeTab === 'cancelled'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Cancelled ({cancelledCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('all')}
                    className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                      activeTab === 'all'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    All ({rows.length})
                  </button>
                </div>

                <div className="relative w-full sm:w-64 shrink-0">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search guest or destination..."
                    className="w-full rounded-xl bg-white border border-slate-200 pl-9 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-nile focus:ring-1 focus:ring-nile shadow-sm"
                  />
                </div>
              </div>

              {/* Bookings List */}
              {filteredBookings.length === 0 ? (
                <div className="rounded-3xl bg-white border border-slate-200 p-12 text-center shadow-sm">
                  <Car className="mx-auto h-12 w-12 text-slate-300 mb-3" />
                  <h3 className="text-base font-bold text-slate-800">No reservations found</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    {search ? 'Try clearing your search query.' : 'New reservation requests will show up here.'}
                  </p>
                </div>
              ) : (
                <div className="grid gap-4">
                  {filteredBookings.map((b) => {
                    const cleanPhone = b.guest_phone ? normalizeWhatsAppPhone(b.guest_phone) : ''
                    const isPending = b.status === 'pending'
                    const isApproved = b.status === 'approved'

                    const resolvedPrice = extractBookingPrice(b, destinations)
                    const priceDisplay = resolvedPrice > 0 ? `$${resolvedPrice} USD` : 'Quote on request'
                    const riskSignals = detectBookingRiskSignals(b, rows)

                    return (
                      <div
                        key={b.id}
                        className={`rounded-2xl border p-3.5 sm:p-5 transition-all shadow-sm w-full max-w-full overflow-hidden ${
                          isPending
                            ? 'bg-white border-amber-300 ring-2 ring-amber-100 hover:border-amber-400'
                            : isApproved
                            ? 'bg-white border-emerald-200 hover:border-emerald-300'
                            : 'bg-slate-50 border-slate-200 opacity-80'
                        }`}
                      >
                        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                          {/* Traveler & Route Info */}
                          <div className="space-y-2 min-w-0 flex-1 w-full overflow-hidden">
                            {/* Status & Timing Bar */}
                            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-xs">
                              <span
                                className={`shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                                  b.status === 'cancelled'
                                    ? 'bg-red-100 text-red-800 border border-red-300'
                                    : isPending
                                    ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                    : isApproved
                                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                    : 'bg-rose-100 text-rose-800 border border-rose-200'
                                }`}
                              >
                                {b.status === 'cancelled' ? 'Cancelled by customer' : b.status}
                              </span>

                              <span className="shrink-0 flex items-center gap-1 text-slate-500 font-mono text-[11px]">
                                <Calendar className="h-3 w-3 text-slate-400" />
                                {new Date(b.pickup_at).toLocaleDateString([], {
                                  weekday: 'short',
                                  month: 'short',
                                  day: 'numeric',
                                })}{' '}
                                ·{' '}
                                {new Date(b.pickup_at).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>

                              {/* Airport Meet & Greet Tag if airport route */}
                              <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-slate-100 text-slate-700 px-2 py-0.5 text-[10px] font-semibold border border-slate-200">
                                <ShieldCheck className="h-3 w-3 text-amber-600" />
                                <span>Verified Ride</span>
                              </span>
                            </div>

                            {/* Guest Name & Route */}
                            <div className="min-w-0 max-w-full">
                              <div className="flex items-center gap-2">
                                <h3 className="text-base sm:text-lg font-black text-slate-900 truncate">
                                  {b.guest_name}
                                </h3>
                                {!b.guest_email && (
                                  <span className="text-[10px] font-semibold text-slate-400 bg-slate-100 px-2 py-0.5 rounded border border-slate-200 shrink-0">
                                    No email
                                  </span>
                                )}
                              </div>
                              <p className="text-xs sm:text-sm font-bold text-nile mt-0.5 flex items-start gap-1.5 min-w-0">
                                <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400 mt-0.5" />
                                <span className="break-words min-w-0">
                                  {b.pickup_location} → {b.dropoff_location}
                                </span>
                              </p>
                            </div>

                            {/* Suspicious / Risk Signals Warning Pills */}
                            {riskSignals.length > 0 && (
                              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                {riskSignals.map((sig, sIdx) => (
                                  <span
                                    key={sIdx}
                                    className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] sm:text-[11px] font-bold border ${
                                      sig.level === 'danger'
                                        ? 'bg-rose-50 text-rose-700 border-rose-300'
                                        : 'bg-amber-50 text-amber-800 border-amber-300'
                                    }`}
                                  >
                                    <AlertTriangle className="h-3 w-3 shrink-0" />
                                    <span>{sig.reason}</span>
                                  </span>
                                ))}
                              </div>
                            )}

                            {/* Trip Specs */}
                            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 pt-1">
                              <span className="flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200 font-semibold text-slate-800">
                                <Car className="h-3.5 w-3.5 text-nile" />
                                <span>{b.vehicle_type ? b.vehicle_type.toUpperCase() : 'SEDAN'}</span>
                              </span>

                              <span className="flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
                                <Users className="h-3.5 w-3.5 text-emerald-600" />
                                <span>{b.passengers_count ?? b.passengers} Guests</span>
                              </span>

                              <span className="flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
                                <Briefcase className="h-3.5 w-3.5 text-amber-600" />
                                <span>{b.luggage_count ?? b.bags} Bags</span>
                              </span>
                            </div>

                            {/* Formatted Notes Badges on their own row to prevent mobile blowout */}
                            {renderBookingBadgesAndNotes(b)}
                          </div>

                          {/* Price Tag & Action Center */}
                          <div className="flex flex-col gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-200 w-full lg:w-auto shrink-0 lg:items-end">
                            {/* Price */}
                            <div className="flex items-baseline justify-between lg:justify-end gap-2 w-full lg:w-auto">
                              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block">
                                Cash Rate (USD)
                              </span>
                              <span className="text-xl sm:text-2xl font-black text-slate-900">{priceDisplay}</span>
                            </div>

                            {/* Direct Communication & Decision Buttons */}
                            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 w-full lg:w-auto justify-start sm:justify-end">
                              {cleanPhone && (
                                <>
                                  <a
                                    href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(
                                      `Hello ${b.guest_name}! Submarina Trips team here regarding your trip from ${b.pickup_location} to ${b.dropoff_location}.`
                                    )}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="min-h-[44px] min-w-[44px] p-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white transition-all shadow-sm border border-emerald-200 shrink-0 flex items-center justify-center touch-manipulation"
                                    title="Open WhatsApp Chat"
                                  >
                                    <MessageCircle className="h-4 w-4" />
                                  </a>
                                  <a
                                    href={`tel:${b.guest_phone}`}
                                    className="min-h-[44px] min-w-[44px] p-2.5 rounded-xl bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white transition-all shadow-sm border border-blue-200 shrink-0 flex items-center justify-center touch-manipulation"
                                    title="Call Traveler Phone"
                                  >
                                    <Phone className="h-4 w-4" />
                                  </a>
                                </>
                              )}

                              {/* Pending Decision Buttons */}
                              {isPending && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => openBookingModal(b, 'approved')}
                                    className="min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black transition-all shadow-md flex items-center justify-center gap-1.5 shrink-0 touch-manipulation"
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                    <span>Accept</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openBookingModal(b, 'rejected')}
                                    className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-700 text-xs font-bold transition-all border border-slate-200 shrink-0 touch-manipulation flex items-center justify-center"
                                  >
                                    Decline
                                  </button>
                                </>
                              )}

                              {/* Delete action */}
                              <button
                                type="button"
                                onClick={() => handleDeleteBooking(b.id)}
                                className="min-h-[44px] min-w-[44px] p-2.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0 flex items-center justify-center touch-manipulation"
                                title="Delete Record"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {/* ========================================================================= */}
          {/* VIEW 2: ROUTES, VEHICLES & PHOTO MANAGEMENT */}
          {/* ========================================================================= */}
          {currentView === 'routes' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white border border-slate-200 p-5 rounded-2xl shadow-sm">
                <div>
                  <h3 className="text-base font-black text-slate-900">Configured Routes & Static Excursions</h3>
                  <p className="text-xs text-slate-500">
                    All prices in US Dollars ($). Each trip includes high-res photo, vehicles matrix & highlights.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleOpenCreateTrip}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-nile hover:bg-ink text-white text-xs font-bold transition-all shadow-md"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Custom Route</span>
                </button>
              </div>

              {/* 13 Configured Routes with Photo Thumbnails & Details */}
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {STATIC_TRIPS.map((tr) => {
                  const override = destinations.find((d) => d.slug === tr.id)
                  const displayTitle = override?.name || tr.title
                  const displayDesc = override?.description || tr.description
                  const displayImage = override?.image_url || tr.imageUrl

                  return (
                    <div
                      key={tr.id}
                      className={`overflow-hidden rounded-2xl bg-white border shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow ${
                        override ? 'border-emerald-300 ring-2 ring-emerald-100' : 'border-slate-200'
                      }`}
                    >
                      {/* Trip Photo Preview */}
                      <div className="relative h-44 w-full overflow-hidden bg-slate-100">
                        <img
                          src={displayImage}
                          alt={displayTitle}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                        <span className="absolute top-2.5 left-2.5 rounded-full bg-nile px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow">
                          {tr.category}
                        </span>
                        {override && (
                          <span className="absolute top-2.5 right-2.5 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white shadow flex items-center gap-1">
                            <Check className="h-3 w-3" />
                            <span>Custom Edit</span>
                          </span>
                        )}
                        {!override && tr.category === 'airport' && (
                          <span className="absolute top-2.5 right-2.5 rounded-full bg-black/60 backdrop-blur-sm px-2 py-0.5 text-[10px] font-semibold text-amber-300 border border-white/20">
                            Meet & Greet
                          </span>
                        )}
                      </div>

                      <div className="p-4 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="text-base font-black text-slate-900 leading-snug">{displayTitle}</h4>
                          </div>
                          <p className="text-xs text-slate-500 mt-1 line-clamp-2">{displayDesc}</p>
                        </div>

                        <div className="mt-4 pt-3 border-t border-slate-100 space-y-2 text-xs">
                          {override ? (
                            override.per_person_price_usd != null && Number(override.per_person_price_usd) > 0 ? (
                              <div className="flex items-center justify-between">
                                <span className="text-slate-500 font-medium">Rate:</span>
                                <span className="font-black text-slate-900">${override.per_person_price_usd} USD / person</span>
                              </div>
                            ) : (
                              <>
                                {override.price_usd != null && Number(override.price_usd) > 0 && (
                                  <div className="flex items-center justify-between">
                                    <span className="text-slate-500 font-medium">Sedan:</span>
                                    <span className="font-black text-slate-900">
                                      ${override.price_usd} USD
                                      {override.roundtrip_price_usd != null && Number(override.roundtrip_price_usd) > 0 && (
                                        <span className="text-slate-500 font-normal ml-1">
                                          (RT: ${override.roundtrip_price_usd})
                                        </span>
                                      )}
                                    </span>
                                  </div>
                                )}
                                {override.luxury_price_usd != null && Number(override.luxury_price_usd) > 0 && (
                                  <div className="flex items-center justify-between">
                                    <span className="text-slate-500 font-medium">VIP Luxury:</span>
                                    <span className="font-bold text-slate-700">
                                      ${override.luxury_price_usd} USD
                                      {override.luxury_roundtrip_price_usd != null && Number(override.luxury_roundtrip_price_usd) > 0 && (
                                        <span className="text-slate-500 font-normal ml-1">
                                          (RT: ${override.luxury_roundtrip_price_usd})
                                        </span>
                                      )}
                                    </span>
                                  </div>
                                )}
                                {override.hiace_price_usd != null && Number(override.hiace_price_usd) > 0 && (
                                  <div className="flex items-center justify-between">
                                    <span className="text-slate-500 font-medium">HiAce Van:</span>
                                    <span className="font-bold text-slate-700">
                                      ${override.hiace_price_usd} USD
                                      {override.hiace_roundtrip_price_usd != null && Number(override.hiace_roundtrip_price_usd) > 0 && (
                                        <span className="text-slate-500 font-normal ml-1">
                                          (RT: ${override.hiace_roundtrip_price_usd})
                                        </span>
                                      )}
                                    </span>
                                  </div>
                                )}
                              </>
                            )
                          ) : tr.isPerPerson ? (
                            <div className="flex items-center justify-between">
                              <span className="text-slate-500 font-medium">Rate:</span>
                              <span className="font-black text-slate-900">${tr.perPersonRate} USD / person</span>
                            </div>
                          ) : (
                            <>
                              {Boolean(tr.sedanPrice?.oneWay) && (
                                <div className="flex items-center justify-between">
                                  <span className="text-slate-500 font-medium">Sedan:</span>
                                  <span className="font-black text-slate-900">
                                    ${tr.sedanPrice.oneWay} USD
                                    {tr.allowRoundTrip && tr.sedanPrice.roundTrip && (
                                      <span className="text-slate-500 font-normal ml-1">
                                        (RT: ${tr.sedanPrice.roundTrip})
                                      </span>
                                    )}
                                  </span>
                                </div>
                              )}
                              {Boolean(tr.luxuryPrice?.oneWay) && (
                                <div className="flex items-center justify-between">
                                  <span className="text-slate-500 font-medium">VIP Luxury:</span>
                                  <span className="font-bold text-slate-700">
                                    ${tr.luxuryPrice?.oneWay} USD
                                    {tr.allowRoundTrip && tr.luxuryPrice?.roundTrip && (
                                      <span className="text-slate-500 font-normal ml-1">
                                        (RT: ${tr.luxuryPrice?.roundTrip})
                                      </span>
                                    )}
                                  </span>
                                </div>
                              )}
                              {Boolean(tr.hiacePrice?.oneWay) && (
                                <div className="flex items-center justify-between">
                                  <span className="text-slate-500 font-medium">HiAce Van:</span>
                                  <span className="font-bold text-slate-700">
                                    ${tr.hiacePrice?.oneWay} USD
                                    {tr.allowRoundTrip && tr.hiacePrice?.roundTrip && (
                                      <span className="text-slate-500 font-normal ml-1">
                                        (RT: ${tr.hiacePrice?.roundTrip})
                                      </span>
                                    )}
                                  </span>
                                </div>
                              )}
                            </>
                          )}

                          <div className="pt-2 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleOpenEditStaticTrip(tr)}
                              className="flex-1 py-1.5 px-3 rounded-xl bg-slate-100 hover:bg-nile hover:text-white text-slate-700 text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                              <span>{override ? 'Edit Custom Details' : 'Edit Route & Photo'}</span>
                            </button>
                            {override && (
                              <button
                                type="button"
                                onClick={() => handleResetStaticTrip(tr.id)}
                                className="p-1.5 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                                title="Reset to Defaults"
                              >
                                <RefreshCw className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}

                {/* Custom DB Destinations (Excludes static routes already displayed above to prevent duplicates) */}
                {destinations
                  .filter(
                    (d) =>
                      !STATIC_TRIPS.some(
                        (st) =>
                          st.id === d.slug ||
                          st.title.trim().toLowerCase() === d.name?.trim().toLowerCase() ||
                          (d.slug && st.id.replace(/-/g, '') === d.slug.replace(/-/g, ''))
                      )
                  )
                  .map((d) => (
                    <div
                      key={d.id}
                      className="overflow-hidden rounded-2xl bg-white border border-amber-200 shadow-sm flex flex-col justify-between"
                    >
                    {d.image_url && (
                      <div className="h-40 w-full overflow-hidden bg-slate-100">
                        <img src={d.image_url} alt={d.name} className="h-full w-full object-cover" />
                      </div>
                    )}
                    <div className="p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                          Custom Route
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEditTrip(d)}
                            className="p-1.5 text-slate-500 hover:text-slate-900 rounded"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteTrip(d.id)}
                            className="p-1.5 text-slate-500 hover:text-red-600 rounded"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <h4 className="text-base font-black text-slate-900 mt-2">{d.name}</h4>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">{d.description}</p>
                      <div className="mt-4 pt-3 border-t border-slate-100 space-y-1.5 text-xs">
                        {d.per_person_price_usd != null && Number(d.per_person_price_usd) > 0 ? (
                          <div className="flex items-center justify-between">
                            <span className="text-slate-500 font-medium">Rate:</span>
                            <span className="font-black text-slate-900">${d.per_person_price_usd} USD / person</span>
                          </div>
                        ) : (
                          <>
                            {d.price_usd != null && Number(d.price_usd) > 0 && (
                              <div className="flex items-center justify-between">
                                <span className="text-slate-500 font-medium">Sedan:</span>
                                <span className="font-black text-slate-900">
                                  ${d.price_usd} USD
                                  {d.roundtrip_price_usd != null && Number(d.roundtrip_price_usd) > 0 && (
                                    <span className="text-slate-500 font-normal ml-1">
                                      (RT: ${d.roundtrip_price_usd})
                                    </span>
                                  )}
                                </span>
                              </div>
                            )}
                            {d.luxury_price_usd != null && Number(d.luxury_price_usd) > 0 && (
                              <div className="flex items-center justify-between">
                                <span className="text-slate-500 font-medium">VIP Luxury:</span>
                                <span className="font-bold text-slate-700">
                                  ${d.luxury_price_usd} USD
                                  {d.luxury_roundtrip_price_usd != null && Number(d.luxury_roundtrip_price_usd) > 0 && (
                                    <span className="text-slate-500 font-normal ml-1">
                                      (RT: ${d.luxury_roundtrip_price_usd})
                                    </span>
                                  )}
                                </span>
                              </div>
                            )}
                            {d.hiace_price_usd != null && Number(d.hiace_price_usd) > 0 && (
                              <div className="flex items-center justify-between">
                                <span className="text-slate-500 font-medium">HiAce Van:</span>
                                <span className="font-bold text-slate-700">
                                  ${d.hiace_price_usd} USD
                                  {d.hiace_roundtrip_price_usd != null && Number(d.hiace_roundtrip_price_usd) > 0 && (
                                    <span className="text-slate-500 font-normal ml-1">
                                      (RT: ${d.hiace_roundtrip_price_usd})
                                    </span>
                                  )}
                                </span>
                              </div>
                            )}
                          </>
                        )}
                        <div className="pt-2">
                          <button
                            type="button"
                            onClick={() => handleOpenEditTrip(d)}
                            className="w-full py-1.5 px-3 rounded-xl bg-slate-100 hover:bg-nile hover:text-white text-slate-700 text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                            <span>Edit Custom Details</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* VIEW 3: REVIEWS MODERATION & MANAGEMENT */}
          {/* ========================================================================= */}
          {currentView === 'reviews' && (
            <div className="space-y-6">
              {/* Header & Quick Action */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white border border-slate-200 p-5 rounded-2xl shadow-sm">
                <div>
                  <h3 className="text-base font-black text-slate-900">Customer Reviews & Social Proof</h3>
                  <p className="text-xs text-slate-500">
                    Manage published reviews, verify test feedback, and publish/hide reviews instantly.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setNewReviewModal(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-nile hover:bg-ink text-white text-xs font-bold transition-all shadow-md"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Test Review</span>
                </button>
              </div>

              {/* Review KPI Stats */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block">
                    Total Reviews
                  </span>
                  <div className="mt-2 flex items-baseline justify-between">
                    <span className="text-2xl font-black text-slate-900">{reviews.length}</span>
                    <span className="text-xs font-semibold text-slate-500">Submitted</span>
                  </div>
                </div>

                <div
                  onClick={() => setReviewFilter('approved')}
                  className="cursor-pointer rounded-2xl bg-white border border-slate-200 p-4 shadow-sm hover:border-emerald-400 transition-colors"
                >
                  <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-600 block">
                    Published Live
                  </span>
                  <div className="mt-2 flex items-baseline justify-between">
                    <span className="text-2xl font-black text-emerald-600">{approvedReviewsCount}</span>
                    <span className="text-xs font-semibold text-emerald-700">Active</span>
                  </div>
                </div>

                <div
                  onClick={() => setReviewFilter('pending')}
                  className="cursor-pointer rounded-2xl bg-white border border-slate-200 p-4 shadow-sm hover:border-amber-400 transition-colors"
                >
                  <span className="text-[10px] uppercase font-bold tracking-wider text-amber-600 block">
                    Pending Moderation
                  </span>
                  <div className="mt-2 flex items-baseline justify-between">
                    <span className="text-2xl font-black text-amber-600">{pendingReviewsCount}</span>
                    <span className="text-xs font-semibold text-amber-700">Unapproved</span>
                  </div>
                </div>

                <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-amber-500 block">
                    Average Score
                  </span>
                  <div className="mt-2 flex items-baseline justify-between">
                    <span className="text-2xl font-black text-slate-900">
                      {reviews.length > 0
                        ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1)
                        : '5.0'}
                    </span>
                    <span className="text-xs font-semibold text-amber-600 flex items-center gap-0.5">
                      <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" /> / 5.0
                    </span>
                  </div>
                </div>
              </div>

              {/* Review Filter Tabs */}
              <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl w-fit border border-slate-200">
                <button
                  type="button"
                  onClick={() => setReviewFilter('all')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    reviewFilter === 'all'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All ({reviews.length})
                </button>
                <button
                  type="button"
                  onClick={() => setReviewFilter('approved')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    reviewFilter === 'approved'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Published ({approvedReviewsCount})
                </button>
                <button
                  type="button"
                  onClick={() => setReviewFilter('pending')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    reviewFilter === 'pending'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Pending ({pendingReviewsCount})
                </button>
              </div>

              {/* Reviews Cards Grid */}
              {filteredReviews.length === 0 ? (
                <div className="rounded-3xl bg-white border border-slate-200 p-12 text-center shadow-sm">
                  <MessageSquareQuote className="mx-auto h-12 w-12 text-slate-300 mb-3" />
                  <h3 className="text-base font-bold text-slate-800">No reviews found in this filter</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Click "Add Test Review" above to publish your first testimonial.
                  </p>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredReviews.map((r) => (
                    <div
                      key={r.id}
                      className={`rounded-2xl border p-5 flex flex-col justify-between shadow-sm transition-all ${
                        r.is_approved ? 'bg-white border-slate-200' : 'bg-amber-50/50 border-amber-200'
                      }`}
                    >
                      <div>
                        {/* Status & Rating */}
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center text-amber-500 gap-0.5">
                            {[...Array(5)].map((_, i) => (
                              <Star
                                key={i}
                                className={`h-4 w-4 ${
                                  i < r.rating
                                    ? 'fill-amber-500 text-amber-500'
                                    : 'text-slate-200 stroke-slate-300'
                                }`}
                              />
                            ))}
                          </div>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              r.is_approved
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {r.is_approved ? 'Live' : 'Hidden'}
                          </span>
                        </div>

                        {/* Reviewer */}
                        <h4 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                          <span>{r.guest_flag || '🌍'}</span>
                          <span>{r.guest_name}</span>
                          <span className="text-xs font-normal text-slate-400">({r.guest_country})</span>
                        </h4>

                        <p className="text-xs font-semibold text-nile mt-0.5">{r.trip_route}</p>

                        <p className="text-xs text-slate-600 mt-2.5 leading-relaxed italic bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                          "{r.review_text}"
                        </p>
                      </div>

                      {/* Card Action Controls */}
                      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                        <button
                          type="button"
                          onClick={() => handleToggleReviewApproval(r)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                            r.is_approved
                              ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                              : 'bg-emerald-600 text-white hover:bg-emerald-700'
                          }`}
                        >
                          {r.is_approved ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                          <span>{r.is_approved ? 'Hide' : 'Publish'}</span>
                        </button>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setEditingReview(r)}
                            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
                            title="Edit Review"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteReview(r.id)}
                            className="p-1.5 text-slate-500 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                            title="Delete Review"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ========================================================================= */}
          {/* VIEW 4: ANALYTICS & REVENUE */}
          {/* ========================================================================= */}
          {currentView === 'analytics' && (
            <div className="space-y-6">
              <div className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
                <div>
                  <h3 className="text-lg font-black text-slate-900">Operational Metrics & Revenue Breakdown</h3>
                  <p className="text-xs text-slate-500">Financial tracking and ride conversion indicators.</p>
                </div>

                <div className="grid sm:grid-cols-3 gap-4 sm:gap-6">
                  <div className="rounded-2xl bg-slate-50 p-5 border border-slate-200">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Conversion Rate</p>
                    <p className="text-3xl font-black text-emerald-600 mt-2">
                      {rows.length > 0 ? Math.round((approvedCount / rows.length) * 100) : 0}%
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1">Confirmed vs Total inquiries</p>
                  </div>

                  <div className="rounded-2xl bg-slate-50 p-5 border border-slate-200">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Average Ride Value</p>
                    <p className="text-3xl font-black text-amber-600 mt-2">
                      ${approvedCount > 0 ? Math.round(totalUSDRevenue / approvedCount) : 0} USD
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1">Per confirmed trip</p>
                  </div>

                  <div className="rounded-2xl bg-slate-50 p-5 border border-slate-200">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Total USD Volume</p>
                    <p className="text-3xl font-black text-slate-900 mt-2">${totalUSDRevenue} USD</p>
                    <p className="text-[11px] text-slate-500 mt-1">100% Cash payment on dropoff</p>
                  </div>
                </div>
              </div>

              {/* Visitor Insights & Country Demographics Card */}
              <div className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Globe className="h-5 w-5 text-nile" />
                      <h4 className="text-base sm:text-lg font-black text-slate-900">
                        Visitor Traffic & Country Demographics
                      </h4>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Real-time country origins from public site visitors (recorded once per session).
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="px-3.5 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-center">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Today</span>
                      <span className="text-sm font-black text-slate-900">
                        {siteVisits.filter((v) => v.created_at?.slice(0, 10) === new Date().toISOString().slice(0, 10)).length}
                      </span>
                    </div>
                    <div className="px-3.5 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-center">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">This Month</span>
                      <span className="text-sm font-black text-slate-900">
                        {siteVisits.filter((v) => v.created_at?.slice(0, 7) === new Date().toISOString().slice(0, 7)).length}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Country Breakdown */}
                {(() => {
                  const countryCounts = siteVisits.reduce((acc, v) => {
                    const code = (v.country_code || 'EG').toUpperCase()
                    acc[code] = (acc[code] || 0) + 1
                    return acc
                  }, {} as Record<string, number>)

                  const topList = Object.entries(countryCounts)
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 8)

                  const maxCount = topList.length > 0 ? topList[0][1] : 1

                  if (topList.length === 0) {
                    return (
                      <div className="p-8 text-center rounded-2xl bg-slate-50 border border-slate-100">
                        <Globe className="mx-auto h-8 w-8 text-slate-300 mb-2" />
                        <p className="text-xs font-bold text-slate-600">No visitor records yet</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Visits from new travelers visiting the website will appear here in real-time.
                        </p>
                      </div>
                    )
                  }

                  return (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                      {topList.map(([code, count]) => {
                        const { name, flag } = getCountryInfo(code)
                        const pct = Math.round((count / maxCount) * 100)
                        return (
                          <div
                            key={code}
                            className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-2"
                          >
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-bold text-slate-900 flex items-center gap-2">
                                <span className="text-base">{flag}</span>
                                <span className="truncate max-w-[160px]">{name}</span>
                              </span>
                              <span className="font-mono font-bold text-slate-600 text-xs">
                                {count} {count === 1 ? 'visit' : 'visits'}
                              </span>
                            </div>
                            <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                              <div
                                className="bg-nile h-1.5 rounded-full transition-all duration-500"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )
                })()}
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* VIEW 5: TOURISTS & CARS PHOTO GALLERY */}
          {/* ========================================================================= */}
          {currentView === 'gallery' && (() => {
            const fleetPhotos = galleryPhotos.filter((p) => p.slug?.startsWith('fleet-photo-'))
            const touristPhotos = galleryPhotos.filter((p) => !p.slug?.startsWith('fleet-photo-'))
            const filteredPhotos =
              galleryFilter === 'fleet'
                ? fleetPhotos
                : galleryFilter === 'tourists'
                ? touristPhotos
                : galleryPhotos

            return (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white border border-slate-200 p-5 rounded-2xl shadow-sm">
                  <div>
                    <h3 className="text-base font-black text-slate-900">Tourists & Fleet Real Photo Showcase</h3>
                    <p className="text-xs text-slate-500">
                      Manage photos for the two separate homepage sections: <strong>Our Modern Fleet (Cars)</strong> and <strong>Happy Travelers (Tourists)</strong>.
                    </p>
                  </div>
                  <div>
                    <button
                      type="button"
                      onClick={() => handleOpenCreateGallery(galleryFilter === 'fleet' ? 'fleet' : 'tourists')}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-nile hover:bg-ink text-white text-xs font-black transition-all shadow-md shrink-0 cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                      <span>+ Add Photo</span>
                    </button>
                  </div>
                </div>

                {/* Section Filter Tabs */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setGalleryFilter('all')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      galleryFilter === 'all'
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    All Photos ({galleryPhotos.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setGalleryFilter('fleet')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                      galleryFilter === 'fleet'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Car className="h-3.5 w-3.5" />
                    <span>Our Modern Fleet ({fleetPhotos.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setGalleryFilter('tourists')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                      galleryFilter === 'tourists'
                        ? 'bg-amber-600 text-white shadow-xs'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Users className="h-3.5 w-3.5" />
                    <span>Happy Travelers ({touristPhotos.length})</span>
                  </button>
                </div>

                {filteredPhotos.length === 0 ? (
                  <div className="rounded-3xl bg-white border border-slate-200 p-12 text-center shadow-sm">
                    <Camera className="mx-auto h-12 w-12 text-slate-300 mb-3" />
                    <h3 className="text-base font-bold text-slate-800">No photos in this section yet</h3>
                    <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                      Click "+ Add Photo" to upload photos and assign them to either the Fleet (Cars) or Travelers (Tourists) section.
                    </p>
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {filteredPhotos.map((p) => {
                      const isFleet = p.slug?.startsWith('fleet-photo-')
                      return (
                        <div
                          key={p.id}
                          className="overflow-hidden rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col justify-between"
                        >
                          <div className="relative h-48 w-full overflow-hidden bg-slate-100">
                            {p.image_url ? (
                              <img src={p.image_url} alt={p.name} className="h-full w-full object-cover" />
                            ) : (
                              <div className="h-full w-full flex items-center justify-center text-slate-400">
                                <ImageIcon className="h-8 w-8" />
                              </div>
                            )}
                            <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow ${
                                  isFleet ? 'bg-emerald-600' : 'bg-amber-600'
                                }`}
                              >
                                {isFleet ? 'Cars Section' : 'Tourists Section'}
                              </span>
                            </div>
                            <span className="absolute bottom-2.5 right-2.5 rounded-full bg-black/60 backdrop-blur-xs px-2 py-0.5 text-[10px] font-semibold text-white">
                              {p.badge || 'Verified'}
                            </span>
                          </div>

                          <div className="p-4 flex-1 flex flex-col justify-between">
                            <div>
                              <h4 className="text-sm font-black text-slate-900">{p.name}</h4>
                              <p className="text-xs text-slate-500 mt-1 line-clamp-2">{p.description}</p>
                            </div>

                            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                              <span className="text-[11px] font-semibold text-emerald-600 flex items-center gap-1">
                                <Check className="h-3 w-3" /> Live on Website
                              </span>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditGallery(p)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-nile hover:bg-slate-100 transition-colors"
                                  title="Edit Photo Details"
                                >
                                  <Edit2 className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteGalleryPhoto(p.id)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                                  title="Delete Photo"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })()}

          {/* ========================================================================= */}
          {/* VIEW 6: PLATFORM & DISPATCH SETTINGS */}
          {/* ========================================================================= */}
          {currentView === 'settings' && (
            <div className="max-w-2xl bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
              <div>
                <h3 className="text-lg font-black text-slate-900">Platform & Dispatch Settings</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Configure notification dispatch routing and driver hotline details.
                </p>
              </div>

              <form onSubmit={handleSaveSettings} className="space-y-5">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5 text-nile" />
                    <span>Dispatch Notification Email</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={driverEmailSetting}
                    onChange={(e) => setDriverEmailSetting(e.target.value)}
                    placeholder="e.g. submarinatrips@gmail.com"
                    className="w-full rounded-xl bg-slate-50 border border-slate-300 p-3 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-nile focus:bg-white"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    All instant booking notification alerts and traveler inquiries are routed to this email address.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Driver Hotline & WhatsApp Number</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={driverPhoneSetting}
                    onChange={(e) => setDriverPhoneSetting(e.target.value)}
                    placeholder="e.g. +201010846281"
                    className="w-full rounded-xl bg-slate-50 border border-slate-300 p-3 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-nile focus:bg-white font-mono"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    Displayed in the public site header, WhatsApp links, and confirmation messages.
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-end">
                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="px-6 py-2.5 rounded-xl bg-nile hover:bg-ink text-white text-xs font-black shadow-md transition-all"
                  >
                    {savingSettings ? 'Saving Settings…' : 'Save Platform Settings'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ========================================================================= */}
          {/* VIEW 7: SYSTEM HEALTH & DIAGNOSTICS */}
          {/* ========================================================================= */}
          {currentView === 'health' && (
            <div className="space-y-6">
              {/* Header Card */}
              <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Activity className="h-5 w-5 text-nile" />
                    <h3 className="text-lg font-black text-slate-900">System Health & Operational Status</h3>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Live Supabase database telemetry, client error tracking, and dispatch notification integrity.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={testDbPing}
                  disabled={testingPing}
                  className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-2 shrink-0 disabled:opacity-60"
                >
                  <RefreshCw className={`h-4 w-4 ${testingPing ? 'animate-spin' : ''}`} />
                  <span>{testingPing ? 'Testing Ping...' : 'Test DB Latency'}</span>
                </button>
              </div>

              {/* Status Grid Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* 1. Supabase DB Ping Latency */}
                <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
                      Database Ping
                    </span>
                    <Database className="h-4 w-4 text-nile" />
                  </div>
                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="text-2xl sm:text-3xl font-black text-slate-900">
                      {dbLatencyMs !== null && dbLatencyMs >= 0 ? `${dbLatencyMs} ms` : '—'}
                    </span>
                    {dbLatencyMs !== null && dbLatencyMs >= 0 && (
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          dbLatencyMs < 250
                            ? 'bg-emerald-100 text-emerald-800'
                            : dbLatencyMs < 600
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {dbLatencyMs < 250 ? 'Optimal' : dbLatencyMs < 600 ? 'Moderate' : 'High'}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">Direct round-trip Supabase API ping</p>
                </div>

                {/* 2. Unnotified Bookings */}
                {(() => {
                  const unnotifiedList = rows.filter((r) => !r.notified_at)
                  return (
                    <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
                          Unnotified Rides
                        </span>
                        <Mail className="h-4 w-4 text-amber-600" />
                      </div>
                      <div className="mt-3 flex items-baseline gap-2">
                        <span
                          className={`text-2xl sm:text-3xl font-black ${
                            unnotifiedList.length > 0 ? 'text-amber-600' : 'text-emerald-600'
                          }`}
                        >
                          {unnotifiedList.length}
                        </span>
                        <span className="text-xs font-semibold text-slate-500">
                          {unnotifiedList.length === 0 ? 'All delivered' : 'Pending dispatch'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">Bookings without verified email dispatch</p>
                    </div>
                  )
                })()}

                {/* 3. Spam / Pending Reviews */}
                <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
                      Pending Reviews
                    </span>
                    <ShieldAlert className="h-4 w-4 text-purple-600" />
                  </div>
                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="text-2xl sm:text-3xl font-black text-slate-900">{pendingReviewsCount}</span>
                    <span className="text-xs font-semibold text-slate-500">Unapproved</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">Reviews awaiting moderation or blocked by spam filter</p>
                </div>
              </div>

              {/* Unnotified Bookings Table / Action Cards */}
              {(() => {
                const unnotifiedBookings = rows.filter((r) => !r.notified_at)
                if (unnotifiedBookings.length === 0) return null

                return (
                  <div className="rounded-3xl bg-amber-50/60 border border-amber-200 p-5 sm:p-6 shadow-sm space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="h-5 w-5 text-amber-600" />
                        <h4 className="text-sm font-black text-amber-950">
                          Unnotified Bookings ({unnotifiedBookings.length})
                        </h4>
                      </div>
                      <span className="text-xs font-semibold text-amber-800">
                        May require manual email re-dispatch
                      </span>
                    </div>

                    <div className="grid gap-3">
                      {unnotifiedBookings.map((b) => (
                        <div
                          key={b.id}
                          className="rounded-2xl bg-white border border-amber-200 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-xs"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-black text-slate-900">{b.guest_name}</p>
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                                {b.status}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 mt-0.5">
                              {b.pickup_location} → {b.dropoff_location} ·{' '}
                              {new Date(b.pickup_at).toLocaleDateString()}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleRetryNotify(b)}
                            disabled={retryingEmailToken === (b.public_token || b.id)}
                            className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-60"
                          >
                            <RefreshCw
                              className={`h-3.5 w-3.5 ${
                                retryingEmailToken === (b.public_token || b.id) ? 'animate-spin' : ''
                              }`}
                            />
                            <span>
                              {retryingEmailToken === (b.public_token || b.id) ? 'Sending...' : 'Retry Email'}
                            </span>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })()}

              {/* Client Runtime Error Logs */}
              <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-100">
                  <div>
                    <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 text-rose-600" />
                      <span>Client Error Telemetry ({clientErrorLogs.length})</span>
                    </h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Frontend crashes and unhandled promise rejections logged silently via ErrorBoundary.
                    </p>
                  </div>

                  {clientErrorLogs.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClearClientLogs}
                      disabled={clearingLogs}
                      className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition-colors border border-rose-200 flex items-center gap-1.5 shrink-0 self-start sm:self-auto disabled:opacity-60"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>{clearingLogs ? 'Clearing...' : 'Clear Logs'}</span>
                    </button>
                  )}
                </div>

                {clientErrorLogs.length === 0 ? (
                  <div className="py-8 text-center">
                    <Check className="mx-auto h-8 w-8 text-emerald-500 mb-2" />
                    <p className="text-xs font-bold text-slate-700">Zero client error logs recorded</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Travelers and visitors have encountered no unhandled browser crashes.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                    {clientErrorLogs.map((log) => (
                      <div
                        key={log.id}
                        className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-2 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-bold text-rose-700 break-all">
                            {log.message}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono shrink-0">
                            {new Date(log.created_at).toLocaleString()}
                          </span>
                        </div>
                        {log.page_path && (
                          <div className="text-[11px] text-slate-600 font-semibold flex items-center gap-1">
                            <span className="text-slate-400 font-normal">Path:</span> {log.page_path}
                          </div>
                        )}
                        {log.stack && (
                          <details className="mt-1">
                            <summary className="text-[10px] text-nile cursor-pointer font-bold hover:underline">
                              View Stack Trace
                            </summary>
                            <pre className="mt-1.5 p-2 rounded-lg bg-slate-900 text-slate-100 text-[10px] font-mono whitespace-pre-wrap overflow-x-auto max-h-40">
                              {log.stack}
                            </pre>
                          </details>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* ========================================================================= */}
      {/* 3. BOOKING DECISION MODAL */}
      {/* ========================================================================= */}
      {activeBooking && modalMode && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm p-3 sm:p-4 flex min-h-full items-center justify-center animate-in fade-in">
          <div className="relative w-full max-w-lg max-h-[calc(100dvh-2rem)] flex flex-col rounded-3xl bg-white border border-slate-200 shadow-2xl text-slate-900 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-white shrink-0">
              <div className="flex items-center gap-2">
                <div
                  className={`size-8 rounded-xl flex items-center justify-center font-bold ${
                    modalMode === 'approved' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                  }`}
                >
                  {modalMode === 'approved' ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    {modalMode === 'approved' ? 'Confirm Reservation & Quote' : 'Decline Reservation'}
                  </h3>
                  <p className="text-xs text-slate-500">Passenger: {activeBooking.guest_name}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeBookingModal}
                className="p-1 rounded-xl text-slate-400 hover:text-slate-800 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4 text-xs">
              {modalErr && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-rose-700 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
                  <span>{modalErr}</span>
                </div>
              )}

              <div className="rounded-xl bg-slate-50 p-3 border border-slate-200 space-y-1">
                <div className="text-slate-500 font-medium">Route:</div>
                <div className="font-bold text-nile text-sm">
                  {activeBooking.pickup_location} → {activeBooking.dropoff_location}
                </div>
                <div className="text-slate-500">
                  {new Date(activeBooking.pickup_at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })} ·{' '}
                  {activeBooking.passengers_count ?? activeBooking.passengers} Guests ·{' '}
                  {activeBooking.vehicle_type?.toUpperCase() || 'SEDAN'}
                </div>
              </div>

              {modalMode === 'approved' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Final Cash Price in US Dollars ($ USD)
                  </label>
                  <input
                    type="number"
                    value={finalPrice}
                    onChange={(e) => setFinalPrice(e.target.value)}
                    placeholder="e.g. 53"
                    className="w-full rounded-xl bg-slate-50 border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 font-bold focus:outline-none focus:border-nile focus:bg-white"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">Passenger pays this exact amount in cash on dropoff.</p>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Message / Confirmation Note to Traveler
                </label>
                <textarea
                  rows={3}
                  value={driverNote}
                  onChange={(e) => setDriverNote(e.target.value)}
                  className="w-full rounded-xl bg-slate-50 border border-slate-300 p-3 text-xs text-slate-900 focus:outline-none focus:border-nile focus:bg-white"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-end gap-2.5 px-6 py-3.5 border-t border-slate-200 bg-slate-50 shrink-0">
              <button
                type="button"
                onClick={closeBookingModal}
                className="w-full sm:w-auto px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleConfirmDecision(false)}
                className={`w-full sm:w-auto px-5 py-2 rounded-xl text-xs font-black transition-all ${
                  modalMode === 'approved'
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-md'
                    : 'bg-rose-600 hover:bg-rose-700 text-white'
                }`}
              >
                {saving ? 'Saving…' : modalMode === 'approved' ? 'Save & Confirm' : 'Decline Ride'}
              </button>
              {modalMode === 'approved' && activeBooking.guest_phone && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleConfirmDecision(true)}
                  className="w-full sm:w-auto px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black transition-all flex items-center justify-center gap-1.5 shadow-md"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Confirm & Open WhatsApp</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. TRIP / DESTINATION EDITOR MODAL (WITH PHOTO URL INPUT) */}
      {/* ========================================================================= */}
      {editingTrip && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm p-3 sm:p-4 flex min-h-full items-center justify-center animate-in fade-in">
          <form
            onSubmit={handleSaveTrip}
            className="relative w-full max-w-2xl max-h-[88vh] flex flex-col rounded-3xl bg-white border border-slate-200 shadow-2xl text-slate-900 overflow-hidden"
          >
            {/* Sticky Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-white shrink-0">
              <div>
                <h3 className="text-base font-black text-slate-900">
                  {isNewTrip ? 'Create New Custom Route' : 'Edit Route Details'}
                </h3>
                <p className="text-xs text-slate-500">
                  {isNewTrip ? 'Add a new trip or excursion to the website' : 'Customize route rates, photo, and details'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingTrip(null)
                  setOriginalTrip(null)
                  setErr('')
                }}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                title="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Scrollable Form Body */}
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4 text-xs">
              {err && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-bold text-xs flex items-center justify-between">
                  <span>⚠ {err}</span>
                  <button type="button" onClick={() => setErr('')} className="p-1 hover:text-rose-900">
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}
              {translationToast && (
                <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 text-purple-800 font-bold text-xs flex items-center justify-between">
                  <span>✨ {translationToast}</span>
                  <button type="button" onClick={() => setTranslationToast(null)} className="p-1 hover:text-purple-900">
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}
              <div>
                <label className="block text-slate-700 font-bold mb-1">Route Name</label>
                <input
                  type="text"
                  required
                  value={editingTrip.name || ''}
                  onChange={(e) => setEditingTrip({ ...editingTrip, name: e.target.value })}
                  placeholder="e.g. Hurghada ↔ Cairo"
                  className="w-full rounded-xl bg-slate-50 border border-slate-300 p-2.5 text-slate-900 focus:outline-none focus:border-nile focus:bg-white"
                />
              </div>

              {/* Trip Category Selector (Clean English Only - Zero Icons, Zero Arabic) */}
              <div className="space-y-1.5">
                <label className="block text-slate-700 font-bold text-xs sm:text-sm">
                  Trip Category
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* 1. Intercity Route */}
                  <button
                    type="button"
                    onClick={() =>
                      setEditingTrip({
                        ...editingTrip,
                        category: 'intercity',
                        badge: editingTrip.badge || 'Popular Route',
                      })
                    }
                    className={`p-3.5 rounded-2xl border text-left transition-all shadow-xs cursor-pointer ${
                      editingTrip.category === 'intercity' || !editingTrip.category
                        ? 'border-2 border-emerald-500 bg-emerald-50/50 ring-2 ring-emerald-100'
                        : 'border border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                    }`}
                  >
                    <div className="font-black text-slate-900 text-xs sm:text-sm">
                      Intercity Route
                    </div>
                    <div className="text-[11px] font-medium text-slate-500 mt-0.5">
                      City-to-city transfers
                    </div>
                  </button>

                  {/* 2. Airport Transfer */}
                  <button
                    type="button"
                    onClick={() =>
                      setEditingTrip({
                        ...editingTrip,
                        category: 'airport',
                        badge: 'Airport Transfer',
                      })
                    }
                    className={`p-3.5 rounded-2xl border text-left transition-all shadow-xs cursor-pointer ${
                      editingTrip.category === 'airport'
                        ? 'border-2 border-blue-500 bg-blue-50/50 ring-2 ring-blue-100'
                        : 'border border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                    }`}
                  >
                    <div className="font-black text-slate-900 text-xs sm:text-sm">
                      Airport Transfer
                    </div>
                    <div className="text-[11px] font-medium text-slate-500 mt-0.5">
                      Airport terminal rides
                    </div>
                  </button>

                  {/* 3. Day Excursion */}
                  <button
                    type="button"
                    onClick={() =>
                      setEditingTrip({
                        ...editingTrip,
                        category: 'excursion',
                        badge: 'VIP Excursion',
                      })
                    }
                    className={`p-3.5 rounded-2xl border text-left transition-all shadow-xs cursor-pointer ${
                      editingTrip.category === 'excursion'
                        ? 'border-2 border-amber-500 bg-amber-50/50 ring-2 ring-amber-100'
                        : 'border border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                    }`}
                  >
                    <div className="font-black text-slate-900 text-xs sm:text-sm">
                      Day Excursion
                    </div>
                    <div className="text-[11px] font-medium text-slate-500 mt-0.5">
                      Full-day tours & visits
                    </div>
                  </button>
                </div>
              </div>

              {/* Badge Label */}
              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  Badge Label
                </label>
                <input
                  type="text"
                  value={editingTrip.badge || ''}
                  onChange={(e) => setEditingTrip({ ...editingTrip, badge: e.target.value })}
                  placeholder="e.g. Popular Route, VIP Excursion, Airport Transfer"
                  className="w-full rounded-xl bg-slate-50 border border-slate-300 p-2.5 text-xs text-slate-900 font-semibold focus:outline-none focus:border-nile focus:bg-white focus:ring-2 focus:ring-nile/20"
                />
              </div>

              {/* Trip Photo Upload & URL Field with Live Preview */}
              <div className="space-y-1.5">
                <label className="block text-slate-700 font-bold flex items-center gap-1.5">
                  <Camera className="h-3.5 w-3.5 text-nile" />
                  <span>Trip Photo (Upload to Supabase or URL)</span>
                </label>
                <ImageUpload
                  folder="trips"
                  currentUrl={editingTrip.image_url}
                  onImageUploaded={(url) => setEditingTrip({ ...editingTrip, image_url: url })}
                />
                <input
                  type="url"
                  value={editingTrip.image_url || ''}
                  onChange={(e) => setEditingTrip({ ...editingTrip, image_url: e.target.value })}
                  placeholder="Or paste direct image URL (https://...)"
                  className="w-full rounded-xl bg-slate-50 border border-slate-300 p-2 text-[11px] text-slate-900 focus:outline-none focus:border-nile focus:bg-white"
                />
              </div>

              <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
                <h3 className="text-sm font-bold text-slate-800">{t('admin.promoHeading')}</h3>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="min-w-0">
                    <label htmlFor="trip-original-price" className="mb-1 block text-xs font-bold text-slate-700">
                      {t('admin.originalPriceUsd')}
                    </label>
                    <p id="trip-original-price-hint" className="mb-2 text-[11px] text-slate-500">
                      {t('admin.originalPriceHint')}
                    </p>
                    <input
                      id="trip-original-price"
                      type="number"
                      min="0.01"
                      step="0.01"
                      dir="ltr"
                      value={editingTrip.original_price_usd ?? ''}
                      onChange={(e) => setEditingTrip({
                        ...editingTrip,
                        original_price_usd: e.target.value === '' ? null : Number(e.target.value),
                      })}
                      aria-describedby="trip-original-price-hint"
                      className="w-full min-w-0 rounded-xl border border-slate-300 bg-slate-50 p-2.5 text-sm text-slate-900 focus:border-nile focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div className="min-w-0">
                    <label htmlFor="trip-discount-percent" className="mb-1 block text-xs font-bold text-slate-700">
                      {t('admin.discountPercent')}
                    </label>
                    <p id="trip-discount-percent-hint" className="mb-2 text-[11px] text-slate-500">
                      {t('admin.discountPercentHint')}
                    </p>
                    <input
                      id="trip-discount-percent"
                      type="number"
                      min="1"
                      max="90"
                      step="1"
                      dir="ltr"
                      value={editingTrip.discount_percent ?? ''}
                      onChange={(e) => setEditingTrip({
                        ...editingTrip,
                        discount_percent: e.target.value === '' ? null : Number(e.target.value),
                      })}
                      aria-describedby="trip-discount-percent-hint"
                      className="w-full min-w-0 rounded-xl border border-slate-300 bg-slate-50 p-2.5 text-sm text-slate-900 focus:border-nile focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div className="min-w-0 md:col-span-2">
                    <label htmlFor="trip-discount-badge" className="mb-1 block text-xs font-bold text-slate-700">
                      {t('admin.discountBadge')}
                    </label>
                    <p id="trip-discount-badge-hint" className="mb-2 text-[11px] text-slate-500">
                      {t('admin.discountBadgeHint')}
                    </p>
                    <input
                      id="trip-discount-badge"
                      type="text"
                      value={editingTrip.discount_badge ?? ''}
                      onChange={(e) => setEditingTrip({ ...editingTrip, discount_badge: e.target.value })}
                      placeholder={t('admin.discountBadgePlaceholder')}
                      aria-describedby="trip-discount-badge-hint"
                      className="w-full min-w-0 rounded-xl border border-slate-300 bg-slate-50 p-2.5 text-sm text-slate-900 focus:border-nile focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              </section>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Pickup Default</label>
                  <input
                    type="text"
                    value={editingTrip.pickup_default || ''}
                    onChange={(e) => setEditingTrip({ ...editingTrip, pickup_default: e.target.value })}
                    className="w-full rounded-xl bg-slate-50 border border-slate-300 p-2.5 text-slate-900 focus:outline-none focus:border-nile focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Dropoff Default</label>
                  <input
                    type="text"
                    value={editingTrip.dropoff_default || ''}
                    onChange={(e) => setEditingTrip({ ...editingTrip, dropoff_default: e.target.value })}
                    className="w-full rounded-xl bg-slate-50 border border-slate-300 p-2.5 text-slate-900 focus:outline-none focus:border-nile focus:bg-white"
                  />
                </div>
              </div>

              {/* Vehicle Rates & Pricing Section */}
              <div className="rounded-2xl bg-gradient-to-br from-slate-50 to-slate-100/70 border border-slate-200/90 p-4 sm:p-5 space-y-4 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200/80">
                  <div>
                    <h4 className="text-xs sm:text-sm font-black text-slate-900 tracking-wide">
                      Route Pricing (USD $)
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Set whole US Dollar ($) rates. Uncheck vehicles not offered on this route.
                    </p>
                  </div>
                  <span className="self-start sm:self-auto text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 shadow-xs">
                    Fixed USD Cash
                  </span>
                </div>

                {/* Priced Per Person Toggle */}
                <div className="rounded-2xl bg-white border border-slate-200 p-3.5 shadow-xs">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-black text-slate-900 block">Priced per person</span>
                      <span className="text-[11px] text-slate-500 block">
                        Charge per traveler instead of vehicle class (e.g. group excursions)
                      </span>
                    </div>
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={perPersonEnabled}
                        onChange={(e) => {
                          const checked = e.target.checked
                          setPerPersonEnabled(checked)
                          if (checked) {
                            setSedanEnabled(false)
                            setLuxuryEnabled(false)
                            setHiaceEnabled(false)
                          } else {
                            setSedanEnabled(true)
                          }
                        }}
                        className="h-4 w-4 rounded text-nile focus:ring-nile border-slate-300 cursor-pointer"
                      />
                      <span className="text-xs font-bold text-slate-700">Per Person</span>
                    </label>
                  </div>

                  {perPersonEnabled && (
                    <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                      <label className="text-xs font-bold text-slate-700">
                        Price per person (USD) *
                      </label>
                      <div className="relative w-36">
                        <span className="absolute left-3 top-2 text-slate-400 font-black text-xs">$</span>
                        <input
                          type="number"
                          min="1"
                          step="1"
                          required
                          value={editingTrip.per_person_price_usd != null ? editingTrip.per_person_price_usd : ''}
                          onChange={(e) => {
                            const val = e.target.value === '' ? null : Number(e.target.value)
                            setEditingTrip({ ...editingTrip, per_person_price_usd: val })
                          }}
                          placeholder="e.g. 25"
                          className="w-full rounded-xl bg-slate-50 border border-slate-300 pl-7 pr-3 py-1.5 text-xs font-black text-slate-900 focus:outline-none focus:border-nile focus:bg-white"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* 3 Vehicle Blocks (Hidden when Priced Per Person is ON) */}
                {!perPersonEnabled && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {/* 1. Comfort Sedan */}
                    <div className={`rounded-2xl border p-3.5 shadow-xs transition-colors ${
                      sedanEnabled ? 'bg-white border-slate-200' : 'bg-slate-100/60 border-slate-200/60 opacity-75'
                    }`}>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-black text-slate-800">Sedan (1-3 Pax)</span>
                        <label className="flex items-center gap-1.5 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={sedanEnabled}
                            onChange={(e) => setSedanEnabled(e.target.checked)}
                            className="h-3.5 w-3.5 rounded text-nile focus:ring-nile border-slate-300 cursor-pointer"
                          />
                          <span className="text-[10px] font-bold text-slate-600">Available</span>
                        </label>
                      </div>

                      {sedanEnabled ? (
                        <div className="space-y-2 mt-2">
                          <div>
                            <label className="text-[10px] font-bold text-slate-600 block mb-1">
                              One-way price (USD) *
                            </label>
                            <div className="relative">
                              <span className="absolute left-2.5 top-2 text-slate-400 font-black text-xs">$</span>
                              <input
                                type="number"
                                min="1"
                                step="1"
                                required
                                value={editingTrip.price_usd != null ? editingTrip.price_usd : ''}
                                onChange={(e) => {
                                  const val = e.target.value === '' ? null : Number(e.target.value)
                                  setEditingTrip({ ...editingTrip, price_usd: val })
                                }}
                                placeholder="e.g. 53"
                                className="w-full rounded-xl bg-slate-50 border border-slate-300 pl-6 pr-2.5 py-1.5 text-xs font-black text-slate-900 focus:outline-none focus:border-nile focus:bg-white"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="text-[10px] font-medium text-slate-500 block mb-1">
                              Round-trip price (USD) (optional)
                            </label>
                            <div className="relative">
                              <span className="absolute left-2.5 top-2 text-slate-400 font-bold text-xs">$</span>
                              <input
                                type="number"
                                min="1"
                                step="1"
                                value={editingTrip.roundtrip_price_usd != null ? editingTrip.roundtrip_price_usd : ''}
                                onChange={(e) => {
                                  const val = e.target.value === '' ? null : Number(e.target.value)
                                  setEditingTrip({ ...editingTrip, roundtrip_price_usd: val })
                                }}
                                placeholder="Empty = not offered"
                                className="w-full rounded-xl bg-slate-50 border border-slate-300 pl-6 pr-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:outline-none focus:border-nile focus:bg-white"
                              />
                            </div>
                          </div>
                        </div>
                      ) : (
                        <p className="text-[11px] text-slate-400 italic py-4 text-center">
                          Not offered on this route
                        </p>
                      )}
                    </div>

                    {/* 2. VIP Luxury Car */}
                    <div className={`rounded-2xl border p-3.5 shadow-xs transition-colors ${
                      luxuryEnabled ? 'bg-white border-slate-200' : 'bg-slate-100/60 border-slate-200/60 opacity-75'
                    }`}>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-black text-slate-800">VIP Luxury</span>
                        <label className="flex items-center gap-1.5 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={luxuryEnabled}
                            onChange={(e) => setLuxuryEnabled(e.target.checked)}
                            className="h-3.5 w-3.5 rounded text-nile focus:ring-nile border-slate-300 cursor-pointer"
                          />
                          <span className="text-[10px] font-bold text-slate-600">Available</span>
                        </label>
                      </div>

                      {luxuryEnabled ? (
                        <div className="space-y-2 mt-2">
                          <div>
                            <label className="text-[10px] font-bold text-slate-600 block mb-1">
                              One-way price (USD) *
                            </label>
                            <div className="relative">
                              <span className="absolute left-2.5 top-2 text-slate-400 font-black text-xs">$</span>
                              <input
                                type="number"
                                min="1"
                                step="1"
                                required
                                value={editingTrip.luxury_price_usd != null ? editingTrip.luxury_price_usd : ''}
                                onChange={(e) => {
                                  const val = e.target.value === '' ? null : Number(e.target.value)
                                  setEditingTrip({ ...editingTrip, luxury_price_usd: val })
                                }}
                                placeholder="e.g. 65"
                                className="w-full rounded-xl bg-slate-50 border border-slate-300 pl-6 pr-2.5 py-1.5 text-xs font-black text-slate-900 focus:outline-none focus:border-nile focus:bg-white"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="text-[10px] font-medium text-slate-500 block mb-1">
                              Round-trip price (USD) (optional)
                            </label>
                            <div className="relative">
                              <span className="absolute left-2.5 top-2 text-slate-400 font-bold text-xs">$</span>
                              <input
                                type="number"
                                min="1"
                                step="1"
                                value={editingTrip.luxury_roundtrip_price_usd != null ? editingTrip.luxury_roundtrip_price_usd : ''}
                                onChange={(e) => {
                                  const val = e.target.value === '' ? null : Number(e.target.value)
                                  setEditingTrip({ ...editingTrip, luxury_roundtrip_price_usd: val })
                                }}
                                placeholder="Empty = not offered"
                                className="w-full rounded-xl bg-slate-50 border border-slate-300 pl-6 pr-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:outline-none focus:border-nile focus:bg-white"
                              />
                            </div>
                          </div>
                        </div>
                      ) : (
                        <p className="text-[11px] text-slate-400 italic py-4 text-center">
                          Not offered on this route
                        </p>
                      )}
                    </div>

                    {/* 3. Toyota HiAce Van */}
                    <div className={`rounded-2xl border p-3.5 shadow-xs transition-colors ${
                      hiaceEnabled ? 'bg-white border-slate-200' : 'bg-slate-100/60 border-slate-200/60 opacity-75'
                    }`}>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-black text-slate-800">HiAce Van</span>
                        <label className="flex items-center gap-1.5 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={hiaceEnabled}
                            onChange={(e) => setHiaceEnabled(e.target.checked)}
                            className="h-3.5 w-3.5 rounded text-nile focus:ring-nile border-slate-300 cursor-pointer"
                          />
                          <span className="text-[10px] font-bold text-slate-600">Available</span>
                        </label>
                      </div>

                      {hiaceEnabled ? (
                        <div className="space-y-2 mt-2">
                          <div>
                            <label className="text-[10px] font-bold text-slate-600 block mb-1">
                              One-way price (USD) *
                            </label>
                            <div className="relative">
                              <span className="absolute left-2.5 top-2 text-slate-400 font-black text-xs">$</span>
                              <input
                                type="number"
                                min="1"
                                step="1"
                                required
                                value={editingTrip.hiace_price_usd != null ? editingTrip.hiace_price_usd : ''}
                                onChange={(e) => {
                                  const val = e.target.value === '' ? null : Number(e.target.value)
                                  setEditingTrip({ ...editingTrip, hiace_price_usd: val })
                                }}
                                placeholder="e.g. 65"
                                className="w-full rounded-xl bg-slate-50 border border-slate-300 pl-6 pr-2.5 py-1.5 text-xs font-black text-slate-900 focus:outline-none focus:border-nile focus:bg-white"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="text-[10px] font-medium text-slate-500 block mb-1">
                              Round-trip price (USD) (optional)
                            </label>
                            <div className="relative">
                              <span className="absolute left-2.5 top-2 text-slate-400 font-bold text-xs">$</span>
                              <input
                                type="number"
                                min="1"
                                step="1"
                                value={editingTrip.hiace_roundtrip_price_usd != null ? editingTrip.hiace_roundtrip_price_usd : ''}
                                onChange={(e) => {
                                  const val = e.target.value === '' ? null : Number(e.target.value)
                                  setEditingTrip({ ...editingTrip, hiace_roundtrip_price_usd: val })
                                }}
                                placeholder="Empty = not offered"
                                className="w-full rounded-xl bg-slate-50 border border-slate-300 pl-6 pr-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:outline-none focus:border-nile focus:bg-white"
                              />
                            </div>
                          </div>
                        </div>
                      ) : (
                        <p className="text-[11px] text-slate-400 italic py-4 text-center">
                          Not offered on this route
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Estimated Duration</label>
                  <input
                    type="text"
                    value={editingTrip.duration || ''}
                    onChange={(e) => setEditingTrip({ ...editingTrip, duration: e.target.value })}
                    placeholder="e.g. 2 - 3 hrs"
                    className="w-full rounded-xl bg-slate-50 border border-slate-300 p-2.5 text-slate-900 focus:outline-none focus:border-nile focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Estimated Distance</label>
                  <input
                    type="text"
                    value={editingTrip.distance || ''}
                    onChange={(e) => setEditingTrip({ ...editingTrip, distance: e.target.value })}
                    placeholder="e.g. 235 km"
                    className="w-full rounded-xl bg-slate-50 border border-slate-300 p-2.5 text-slate-900 focus:outline-none focus:border-nile focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Description</label>
                <textarea
                  rows={2}
                  value={editingTrip.description || ''}
                  onChange={(e) => setEditingTrip({ ...editingTrip, description: e.target.value })}
                  className="w-full rounded-xl bg-slate-50 border border-slate-300 p-2.5 text-slate-900 focus:outline-none focus:border-nile focus:bg-white"
                />
              </div>
            </div>

            {/* Sticky Footer Actions */}
            <div className="flex items-center justify-between px-6 py-3.5 border-t border-slate-200 bg-slate-50 shrink-0">
              {!isNewTrip && editingTrip.id && !(editingTrip.slug && STATIC_TRIPS.some((st) => st.id === editingTrip.slug || st.slug === editingTrip.slug)) ? (
                <button
                  type="button"
                  onClick={() => handleDeleteTrip(editingTrip.id!)}
                  className="text-xs text-rose-600 hover:text-rose-700 font-bold px-2 py-1 rounded-lg hover:bg-rose-50 transition-colors"
                >
                  Delete Route
                </button>
              ) : (
                <div />
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={translating || saving}
                  onClick={handleAiRetranslate}
                  className="px-3 py-2 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 text-xs font-bold transition-colors inline-flex items-center gap-1.5 disabled:opacity-50"
                  title="Translate route name and details to Arabic, German, Spanish, French, Italian, and Chinese using Gemini AI"
                >
                  <Sparkles className="h-3.5 w-3.5 text-purple-600" />
                  <span>{translating ? 'Translating…' : 'Re-translate with AI'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingTrip(null)
                    setOriginalTrip(null)
                    setErr('')
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || translating}
                  className="px-5 py-2 rounded-xl bg-nile hover:bg-ink text-white text-xs font-black shadow-md transition-colors disabled:opacity-50"
                >
                  {saving ? 'Saving…' : 'Save Route'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. ADD TEST REVIEW MODAL */}
      {/* ========================================================================= */}
      {newReviewModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm p-3 sm:p-4 flex min-h-full items-center justify-center animate-in fade-in">
          <form
            onSubmit={handleCreateTestReview}
            className="relative w-full max-w-lg max-h-[calc(100dvh-2rem)] flex flex-col rounded-3xl bg-white border border-slate-200 shadow-2xl text-slate-900 overflow-hidden"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-white shrink-0">
              <h3 className="text-base font-black text-slate-900">Add Test Review</h3>
              <button
                type="button"
                onClick={() => setNewReviewModal(false)}
                className="p-1 rounded-xl text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Traveler Name</label>
                  <input
                    type="text"
                    required
                    value={newReviewData.guest_name}
                    onChange={(e) => setNewReviewData({ ...newReviewData, guest_name: e.target.value })}
                    placeholder="e.g. Sarah Jenkins"
                    className="w-full rounded-xl bg-slate-50 border border-slate-300 p-2.5 text-slate-900 focus:outline-none focus:border-nile focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Country</label>
                  <input
                    type="text"
                    required
                    value={newReviewData.guest_country}
                    onChange={(e) => setNewReviewData({ ...newReviewData, guest_country: e.target.value })}
                    placeholder="e.g. United Kingdom"
                    className="w-full rounded-xl bg-slate-50 border border-slate-300 p-2.5 text-slate-900 focus:outline-none focus:border-nile focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Trip Route</label>
                  <CustomSelect
                    options={REVIEW_ROUTE_OPTIONS}
                    value={newReviewData.trip_route}
                    onChange={(val) => setNewReviewData({ ...newReviewData, trip_route: val })}
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Rating (1 to 5 Stars)</label>
                  <CustomSelect
                    options={REVIEW_RATING_OPTIONS}
                    value={newReviewData.rating}
                    onChange={(val) => setNewReviewData({ ...newReviewData, rating: val })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Review Comments</label>
                <textarea
                  rows={3}
                  required
                  value={newReviewData.review_text}
                  onChange={(e) => setNewReviewData({ ...newReviewData, review_text: e.target.value })}
                  placeholder="Share how punctual the driver was, car cleanliness, ice-cold air conditioning, and safe driving..."
                  className="w-full rounded-xl bg-slate-50 border border-slate-300 p-2.5 text-slate-900 focus:outline-none focus:border-nile focus:bg-white"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 px-6 py-3.5 border-t border-slate-200 bg-slate-50 shrink-0">
              <button
                type="button"
                onClick={() => setNewReviewModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-nile hover:bg-ink text-white text-xs font-black shadow-md transition-colors"
              >
                {saving ? 'Publishing…' : 'Publish Review'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 6. EDIT EXISTING REVIEW MODAL */}
      {/* ========================================================================= */}
      {editingReview && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm p-3 sm:p-4 flex min-h-full items-center justify-center animate-in fade-in">
          <form
            onSubmit={handleSaveReview}
            className="relative w-full max-w-lg max-h-[calc(100dvh-2rem)] flex flex-col rounded-3xl bg-white border border-slate-200 shadow-2xl text-slate-900 overflow-hidden"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-white shrink-0">
              <h3 className="text-base font-black text-slate-900">Edit Review</h3>
              <button
                type="button"
                onClick={() => setEditingReview(null)}
                className="p-1 rounded-xl text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Traveler Name</label>
                  <input
                    type="text"
                    required
                    value={editingReview.guest_name}
                    onChange={(e) => setEditingReview({ ...editingReview, guest_name: e.target.value })}
                    className="w-full rounded-xl bg-slate-50 border border-slate-300 p-2.5 text-slate-900 focus:outline-none focus:border-nile focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Country</label>
                  <input
                    type="text"
                    required
                    value={editingReview.guest_country}
                    onChange={(e) => setEditingReview({ ...editingReview, guest_country: e.target.value })}
                    className="w-full rounded-xl bg-slate-50 border border-slate-300 p-2.5 text-slate-900 focus:outline-none focus:border-nile focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Trip Route</label>
                  <input
                    type="text"
                    value={editingReview.trip_route}
                    onChange={(e) => setEditingReview({ ...editingReview, trip_route: e.target.value })}
                    className="w-full rounded-xl bg-slate-50 border border-slate-300 p-2.5 text-slate-900 focus:outline-none focus:border-nile focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Rating</label>
                  <CustomSelect
                    options={EDIT_RATING_OPTIONS}
                    value={editingReview.rating}
                    onChange={(val) => setEditingReview({ ...editingReview, rating: val })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Review Comments</label>
                <textarea
                  rows={3}
                  required
                  value={editingReview.review_text}
                  onChange={(e) => setEditingReview({ ...editingReview, review_text: e.target.value })}
                  className="w-full rounded-xl bg-slate-50 border border-slate-300 p-2.5 text-slate-900 focus:outline-none focus:border-nile focus:bg-white"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="review-approved"
                  checked={editingReview.is_approved}
                  onChange={(e) => setEditingReview({ ...editingReview, is_approved: e.target.checked })}
                  className="rounded border-slate-300 text-nile focus:ring-nile"
                />
                <label htmlFor="review-approved" className="text-xs font-bold text-slate-800">
                  Approved & Visible on Website
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 px-6 py-3.5 border-t border-slate-200 bg-slate-50 shrink-0">
              <button
                type="button"
                onClick={() => setEditingReview(null)}
                className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-nile hover:bg-ink text-white text-xs font-black shadow-md transition-colors"
              >
                {saving ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 7. UPLOAD / EDIT TOURIST / FLEET PHOTO MODAL */}
      {/* ========================================================================= */}
      {newGalleryModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm p-3 sm:p-4 flex min-h-full items-center justify-center animate-in fade-in">
          <form
            onSubmit={handleSaveGalleryPhoto}
            className="relative w-full max-w-lg max-h-[calc(100dvh-2rem)] flex flex-col rounded-3xl bg-white border border-slate-200 shadow-2xl text-slate-900 overflow-hidden"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-white shrink-0">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-nile/10 text-nile">
                  <Camera className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    {editingGalleryPhoto ? 'Edit Showcase Photo' : 'Add Showcase Photo'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {editingGalleryPhoto
                      ? 'Update caption, badge, or image in website showcase'
                      : 'Choose section (Cars or Tourists) and upload image to website'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setNewGalleryModal(false)
                  setEditingGalleryPhoto(null)
                }}
                className="p-1 rounded-xl text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4 text-xs">
              {/* Target Section Selector */}
              <div>
                <label className="block text-slate-700 font-bold mb-1.5">
                  Target Homepage Section
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setNewGalleryData({
                        ...newGalleryData,
                        section: 'fleet',
                        tag: newGalleryData.tag || 'Executive Sedan',
                      })
                    }
                    className={`p-2.5 rounded-xl border text-center transition-all text-xs font-bold ${
                      newGalleryData.section === 'fleet'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    Our Modern Fleet (Cars)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setNewGalleryData({
                        ...newGalleryData,
                        section: 'tourists',
                        tag: newGalleryData.tag || 'Meet & Greet VIP',
                      })
                    }
                    className={`p-2.5 rounded-xl border text-center transition-all text-xs font-bold ${
                      newGalleryData.section === 'tourists'
                        ? 'bg-amber-600 text-white border-amber-600 shadow-sm'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    Happy Travelers (Tourists)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Photo Caption / Description</label>
                <input
                  type="text"
                  required
                  value={newGalleryData.title}
                  onChange={(e) => setNewGalleryData({ ...newGalleryData, title: e.target.value })}
                  placeholder={
                    newGalleryData.section === 'fleet'
                      ? 'e.g. Modern Toyota HiAce VIP Passenger Van'
                      : 'e.g. Happy British family arriving at Luxor Airport with personal chauffeur'
                  }
                  className="w-full rounded-xl bg-slate-50 border border-slate-300 p-2.5 text-slate-900 focus:outline-none focus:border-nile focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Tag / Category Badge</label>
                <CustomSelect
                  options={newGalleryData.section === 'fleet' ? FLEET_TAG_OPTIONS : TOURIST_TAG_OPTIONS}
                  value={newGalleryData.tag}
                  onChange={(val) => setNewGalleryData({ ...newGalleryData, tag: val })}
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Upload Photo to Supabase Bucket</label>
                <ImageUpload
                  folder={newGalleryData.section === 'fleet' ? 'cars' : 'tourists'}
                  currentUrl={newGalleryData.image_url}
                  onImageUploaded={(url) => setNewGalleryData({ ...newGalleryData, image_url: url })}
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 px-6 py-3.5 border-t border-slate-200 bg-slate-50 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setNewGalleryModal(false)
                  setEditingGalleryPhoto(null)
                }}
                className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || !newGalleryData.image_url}
                className="px-5 py-2 rounded-xl bg-nile hover:bg-ink text-white text-xs font-black shadow-md disabled:opacity-50 transition-colors"
              >
                {saving
                  ? 'Saving…'
                  : editingGalleryPhoto
                  ? 'Save Changes'
                  : 'Publish to Website'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
