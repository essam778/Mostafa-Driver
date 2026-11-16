import { useEffect, useState } from 'react'
import { Clock, MapPin, ArrowRight, Check } from 'lucide-react'
import { POPULAR_TRIPS, TripCard } from '../data/trips'
import { useCurrency } from '../context/CurrencyContext'
import { useI18n } from '../context/I18nContext'
import CurrencySwitcher from './CurrencySwitcher'
import { Destination } from '../lib/supabase'

interface TripsSectionProps {
  onSelectTrip: (trip: TripCard) => void
  customDestinations?: Destination[]
}

const BADGES_AR: Record<string, string> = {
  'Must-See': 'الأكثر طلباً',
  'Classic': 'كلاسيكي',
  'Top Rated': 'الأعلى تقييماً',
  'Intercity': 'بين المدن',
  'Quick & Easy': 'سريع ومباشر',
  'Off the Beaten Path': 'وجهة مميزة',
  'Popular': 'شائع',
}

const TRIPS_AR: Record<string, { title: string; pickup: string; dropoff: string; duration: string; distance: string; description: string; highlights: string[] }> = {
  'valley-of-the-kings': {
    title: 'البر الغربي: وادي الملوك وحتشبسوت',
    pickup: 'الأقصر (فندق / كروز النيل)',
    dropoff: 'معالم البر الغربي',
    duration: 'يوم كامل (٥-٦ ساعات)',
    distance: 'تنقل محلي مريح',
    description: 'استكشف مقابر الفراعنة ومعبد الملكة حتشبسوت وتمثالي ممنون براحتك التامة دون استعجال.',
    highlights: ['وادي الملوك', 'معبد حتشبسوت', 'تمثالا ممنون', 'انتظار وعودة شاملة'],
  },
  'aswan-edfu-kom-ombo': {
    title: 'من الأقصر إلى أسوان (إدفو وكوم أمبو)',
    pickup: 'الأقصر (فندق / كروز)',
    dropoff: 'أسوان (فندق / المطار)',
    duration: 'يوم كامل (~٧-٨ ساعات)',
    distance: 'طريق سياحي ٢٤٠ كم',
    description: 'أجمل رحلة برية تربط بين مدينتي الصعيد الساحرتين، مع وقت كافٍ لزيارة معبدي حورس وسوبك.',
    highlights: ['معبد إدفو', 'معبد كوم أمبو', 'أمتعتك بأمان داخل السيارة', 'توصيل لباب الفندق بأسوان'],
  },
  'hurghada': {
    title: 'من الأقصر إلى الغردقة والجونة',
    pickup: 'الأقصر المدينة / المطار',
    dropoff: 'منتجعات الغردقة أو الجونة',
    duration: '٤.٥ - ٥ ساعات',
    distance: 'طريق صحراوي سريع ٣١٠ كم',
    description: 'طريق صحراوي آمن ومريح ومكيف مباشرة من معابد الأقصر إلى شواطئ البحر الأحمر.',
    highlights: ['توصيل مباشر لباب المنتجع', 'طريق صحراوي آمن ومعتمد', 'توقفات للراحة والقهوة', 'راحة وتكييف ممتاز'],
  },
  'karnak-luxor-temple': {
    title: 'البر الشرقي: معبدي الكرنك والأقصر',
    pickup: 'الأقصر (فندق / كروز)',
    dropoff: 'معابد البر الشرقي',
    duration: 'نصف يوم (٣-٤ ساعات)',
    distance: 'جولة داخل المدينة',
    description: 'شاهد بهو الأعمدة الأسطوري بالكرنك وطريق الكباش، مع جولة ساحرة وقت الغروب في معبد الأقصر.',
    highlights: ['بهو أعمدة معبد الكرنك', 'معبد الأقصر ليلاً', 'انتظار على كورنيش النيل', 'مواعيد تحرك مرنة'],
  },
  'cairo-long-distance': {
    title: 'من الأقصر إلى القاهرة وأهرامات الجيزة',
    pickup: 'الأقصر',
    dropoff: 'القاهرة / الجيزة (فندق / المطار)',
    duration: 'يوم كامل (~٨-٩ ساعات)',
    distance: 'طريق سريع ٦٥٠ كم',
    description: 'رحلة خاصة مباشرة من جنوب مصر إلى العاصمة وأهرامات الجيزة مع سائق متمرس على السفر الطويل.',
    highlights: ['سفر مريح وسريع', 'توصيل مباشر للفندق أو المطار', 'توقفات استراحة حسب رغبتك', 'سيارة حديثة ومريحة'],
  },
  'dendera-abydos': {
    title: 'رحلة معبدي دندرة (حتحور) وأبيدوس',
    pickup: 'الأقصر',
    dropoff: 'دندرة وأبيدوس',
    duration: 'يوم كامل (٦-٧ ساعات)',
    distance: '١٤٠ كم شمال الأقصر',
    description: 'اثنان من أروع المعابد المصرية بعيداً عن الزحام، مع سقف دندرة الفلكي الأزرق الساحر وسراديب حتحور.',
    highlights: ['سقف دندرة الفلكي الأزرق', 'سراديب معبد حتحور', 'أبيدوس ومعبد سيتي الأول', 'رحلة هادئة ومميزة'],
  },
  'airport-transfer': {
    title: 'توصيل واستقبال مطار الأقصر الدولي',
    pickup: 'مطار الأقصر / أي فندق',
    dropoff: 'أي فندق / كروز نيل',
    duration: 'مرن وسريع',
    distance: 'من الباب للباب',
    description: 'استقبال خاص ومريح من صالة الوصول مع لافتة باسمك، ومتابعة مجانية لأي تأخير في رحلات الطيران.',
    highlights: ['لافتة باسمك بصالة الوصول', 'متابعة مواعيد الطيران مجاناً', 'مساعدة كاملة في الحقائب', 'توصيل مباشر للفندق أو الكروز'],
  },
}

export default function TripsSection({ onSelectTrip, customDestinations }: TripsSectionProps) {
  const { format } = useCurrency()
  const { t, isRtl } = useI18n()
  const [tripsList, setTripsList] = useState<TripCard[]>(POPULAR_TRIPS)

  useEffect(() => {
    if (customDestinations && customDestinations.length > 0) {
      const mapped: TripCard[] = customDestinations.map((d, index) => {
        const fallback = POPULAR_TRIPS.find((p) => p.slug === d.slug) || POPULAR_TRIPS[index % POPULAR_TRIPS.length]
        return {
          id: d.id,
          slug: d.slug,
          title: d.name,
          pickup: d.pickup_default || fallback?.pickup || 'Luxor',
          dropoff: d.dropoff_default || fallback?.dropoff || d.name,
          duration: d.duration || fallback?.duration || 'Full Day',
          distance: d.distance || fallback?.distance || 'Scenic Highway',
          est_price_egp: d.est_price_egp ?? fallback?.est_price_egp ?? 1000,
          badge: d.badge || fallback?.badge || 'Popular',
          description: d.description || fallback?.description || 'Private journey with Captain Mostafa.',
          highlights: d.highlights && d.highlights.length > 0 ? d.highlights : fallback?.highlights || ['Air conditioned comfort', 'Flexible stops', 'Cold bottled water'],
          imageUrl: d.image_url || fallback?.imageUrl || 'https://images.unsplash.com/photo-1568322445389-f64ac2515020?auto=format&fit=crop&w=640&q=65',
        }
      })
      setTripsList(mapped)
    } else {
      setTripsList(POPULAR_TRIPS)
    }
  }, [customDestinations])

  const handleBookClick = (trip: TripCard) => {
    onSelectTrip(trip)
    const el = document.getElementById('book')
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' })
    }
  }

  // Reusable card renderer
  const renderCard = (trip: TripCard, isMobile: boolean = false) => {
    const arTrip = isRtl ? (TRIPS_AR[trip.slug] || TRIPS_AR[trip.id]) : null
    const title = arTrip?.title || trip.title
    const pickup = arTrip?.pickup || trip.pickup
    const dropoff = arTrip?.dropoff || trip.dropoff
    const duration = arTrip?.duration || trip.duration
    const distance = arTrip?.distance || trip.distance
    const description = arTrip?.description || trip.description
    const highlights = arTrip?.highlights || trip.highlights
    const badge = trip.badge ? (isRtl ? (BADGES_AR[trip.badge] || trip.badge) : trip.badge) : null

    return (
      <article
        key={trip.id}
        className={`group flex flex-col overflow-hidden rounded-3xl bg-sand/40 border border-ink/10 shadow-sm transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:shadow-2xl hover:border-nile/40 ${
          isMobile ? 'w-[82vw] max-w-[310px] shrink-0 snap-center' : 'hover:-translate-y-1.5'
        }`}
      >
        {/* Image banner with badges */}
        <div className={`relative ${isMobile ? 'h-40' : 'h-52'} w-full overflow-hidden bg-ink/20`}>
          <img
            src={trip.imageUrl}
            alt={title}
            className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
            loading="lazy"
            decoding="async"
            width="800"
            height="400"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-transparent" />

          {badge && (
            <span className="absolute top-3 left-3 rtl:left-auto rtl:right-3 rounded-full bg-nile px-2.5 py-0.5 text-[10px] sm:text-xs font-bold uppercase tracking-wider text-white shadow-md">
              {badge}
            </span>
          )}

          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white text-[11px] font-medium">
            <span className="flex items-center gap-1 bg-ink/60 backdrop-blur-md px-2 py-0.5 rounded-full">
              <Clock className="h-3 w-3 text-sand" /> {duration}
            </span>
            <span className="bg-ink/60 backdrop-blur-md px-2 py-0.5 rounded-full">
              {distance}
            </span>
          </div>
        </div>

        {/* Card Body */}
        <div className="flex flex-1 flex-col p-5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-nile">
            <MapPin className="h-3 w-3 shrink-0" />
            <span className="truncate">{pickup} → {dropoff}</span>
          </div>

          <h3 className="mt-1.5 text-lg sm:text-xl font-bold leading-snug text-ink group-hover:text-nile transition-colors duration-300">
            {title}
          </h3>

          <p className="mt-1.5 text-xs text-muted line-clamp-2">
            {description}
          </p>

          {/* Highlights List */}
          <ul className="mt-3 space-y-1 border-t border-ink/10 pt-3 text-[11px] text-ink/80">
            {highlights.slice(0, 2).map((h, i) => (
              <li key={i} className="flex items-center gap-1.5">
                <Check className="h-3 w-3 text-emerald-600 shrink-0" />
                <span className="truncate">{h}</span>
              </li>
            ))}
          </ul>

          {/* Price & Action */}
          <div className="mt-auto flex flex-nowrap items-end justify-between gap-3 pt-3 border-t border-ink/10">
            <div className="min-w-0">
              <span className="block text-[10px] font-semibold uppercase text-muted">{t('trips.estimated')}</span>
              <span className="block whitespace-nowrap text-lg font-black text-ink">
                {format(trip.est_price_egp)}
              </span>
            </div>

            <button
              type="button"
              onClick={() => handleBookClick(trip)}
              className="mb-0.5 inline-flex shrink-0 items-center gap-1.5 rounded-full bg-nile px-4 py-2 text-xs font-bold text-white transition-all duration-300 hover:bg-ink shadow-sm"
            >
              <span>{t('trips.bookBtn')}</span>
              <ArrowRight className="h-3 w-3 rtl:rotate-180" />
            </button>
          </div>
        </div>
      </article>
    )
  }

  return (
    <section id="trips" className="py-12 sm:py-24 px-4 sm:px-6 bg-paper">
      <div className="mx-auto max-w-[1280px]">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 pb-6 sm:pb-10 border-b border-ink/10">
          <div>
            <p className="label text-nile">{t('trips.label')}</p>
            <h2 className="mt-1.5 text-2xl sm:text-4xl lg:text-5xl font-black leading-tight text-ink">
              {t('trips.heading')}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-muted uppercase tracking-wider">{t('trips.currency')}</span>
            <CurrencySwitcher compact />
          </div>
        </div>

        {/* MOBILE VIEW: Horizontal Swipeable Snap Carousel (Cuts vertical scroll completely!) */}
        <div className="mt-6 md:hidden">
          <div className="flex items-center justify-between text-xs font-bold text-muted mb-2 px-1">
            <span>{t('trips.popularRoutes')} ({tripsList.length})</span>
            <span className="text-nile flex items-center gap-1">{t('trips.swipe')}</span>
          </div>

          <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-4 px-1 -mx-4 px-4 scrollbar-none">
            {tripsList.map((trip) => renderCard(trip, true))}
          </div>
        </div>

        {/* DESKTOP VIEW: 3-Column Grid */}
        <div className="hidden md:grid mt-12 gap-8 md:grid-cols-2 lg:grid-cols-3">
          {tripsList.map((trip) => renderCard(trip, false))}
        </div>

        {/* Custom Route Notice */}
        <div className="mt-8 sm:mt-12 rounded-3xl bg-sand p-6 sm:p-8 text-center border border-ink/10 shadow-sm">
          <h4 className="text-base sm:text-xl font-bold text-ink">{t('trips.customTitle')}</h4>
          <p className="mt-1.5 text-xs sm:text-sm text-muted max-w-lg mx-auto">
            {t('trips.customSub')}
          </p>
          <a href="#book" className="pill-nile mt-4 inline-block text-xs sm:text-sm py-2.5 px-6">
            {t('trips.customBtn')}
          </a>
        </div>
      </div>
    </section>
  )
}
