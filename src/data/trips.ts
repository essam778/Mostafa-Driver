import type { TripPricingOffer } from '../lib/tripPricing'

export type VehicleType = 'sedan' | 'luxury' | 'hiace'
export type TripType = 'one-way' | 'round-trip'
export type TripCategory = 'intercity' | 'airport' | 'excursion'

export interface VehiclePricing {
  oneWay: number
  roundTrip?: number
}

export interface TripCard {
  id: string
  slug: string
  category: TripCategory
  title: string
  pickup: string
  dropoff: string
  duration: string
  distance: string
  badge?: string
  originalPriceUsd?: number | null
  discountPercent?: number | null
  discountBadge?: string | null
  description: string
  highlights: string[]
  imageUrl: string
  // Vehicle-specific pricing in USD (derived from DB)
  sedanPrice: VehiclePricing
  luxuryPrice?: VehiclePricing
  hiacePrice?: VehiclePricing
  allowRoundTrip?: boolean
  isPerPerson?: boolean
  perPersonRate?: number
  landmarks?: string[]
  translations?: any
  dbId?: string
  pricing?: TripPricingOffer
  isBookable?: boolean
  fromPrice?: number | null
}

// Fixed Routes & Excursions for Submarina Trips (submarinatrips.com)
export const STATIC_TRIPS: TripCard[] = [
  // ==========================================
  // ROUTE 1: Luxor ↔ Aswan
  // ==========================================
  {
    id: 'luxor-aswan',
    slug: 'luxor-aswan',
    category: 'intercity',
    title: 'Luxor ↔ Aswan',
    pickup: 'Luxor (Hotel / Cruise / Airport)',
    dropoff: 'Aswan (Hotel / Cruise / Airport)',
    duration: '3.5 - 4 hrs (or full day with temple stops)',
    distance: '235 km scenic Nile Valley highway',
    badge: 'Popular Route',
    description: 'Direct comfortable private transfer along the Nile Valley between Luxor and Aswan with optional temple sightseeing stops.',
    highlights: [
      'Complimentary "Meet & Greet" service',
      'Freezing air conditioning & chilled bottled water',
      'Door-to-door hotel / cruise transfer',
      'Flexible stops for tea, photos & refreshments'
    ],
    imageUrl: 'https://images.unsplash.com/photo-1539650116574-8efeb43e2750?auto=format&fit=crop&w=600&q=70',
    sedanPrice: { oneWay: 53, roundTrip: 85 },
    luxuryPrice: { oneWay: 65, roundTrip: 100 },
    hiacePrice: { oneWay: 65, roundTrip: 100 },
    allowRoundTrip: true
  },

  // ==========================================
  // ROUTE 2: Luxor ↔ Hurghada (One-Way Only)
  // ==========================================
  {
    id: 'luxor-hurghada',
    slug: 'luxor-hurghada',
    category: 'intercity',
    title: 'Luxor ↔ Hurghada',
    pickup: 'Luxor (City / Airport / Hotel)',
    dropoff: 'Hurghada / El Gouna (Resort / Airport)',
    duration: '4 - 4.5 hrs',
    distance: '310 km desert highway',
    badge: 'Red Sea Connection',
    description: 'Smooth desert transfer connecting the historical capital of Luxor straight to your coastal Red Sea beach resort in Hurghada or El Gouna.',
    highlights: [
      'Complimentary "Meet & Greet" service',
      'Police & checkpoint clearance across Egypt',
      'Direct resort drop-off at any hotel',
      'Safe licensed highway driver'
    ],
    imageUrl: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=600&q=70',
    sedanPrice: { oneWay: 53 },
    luxuryPrice: { oneWay: 65 },
    hiacePrice: { oneWay: 65 },
    allowRoundTrip: false
  },

  // ==========================================
  // ROUTE 3: Luxor ↔ Marsa Alam (One-Way Only)
  // ==========================================
  {
    id: 'luxor-marsa-alam',
    slug: 'luxor-marsa-alam',
    category: 'intercity',
    title: 'Luxor ↔ Marsa Alam',
    pickup: 'Luxor (City / Hotel / Cruise)',
    dropoff: 'Marsa Alam / Port Ghalib (Resort)',
    duration: '5 - 5.5 hrs',
    distance: '360 km eastern desert route',
    badge: 'Coastal Transfer',
    description: 'Private long-distance journey through the dramatic Eastern Desert mountains directly to the pristine coral beaches of Marsa Alam.',
    highlights: [
      'Complimentary "Meet & Greet" service',
      'Spacious modern sedan or VIP luxury car',
      'Safe rest stops on desert highway',
      'Direct hotel & diving resort drop-off'
    ],
    imageUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=600&q=70',
    sedanPrice: { oneWay: 100 },
    luxuryPrice: { oneWay: 120 },
    // HiAce Van disabled/not listed for this route as specified
    allowRoundTrip: false
  },

  // ==========================================
  // ROUTE 4: Aswan ↔ Marsa Alam (One-Way Only)
  // ==========================================
  {
    id: 'aswan-marsa-alam',
    slug: 'aswan-marsa-alam',
    category: 'intercity',
    title: 'Aswan ↔ Marsa Alam',
    pickup: 'Aswan (Hotel / Cruise / Airport)',
    dropoff: 'Marsa Alam (Resort / Port Ghalib)',
    duration: '5.5 - 6 hrs',
    distance: '370 km scenic desert route',
    badge: 'Direct Link',
    description: 'Travel effortlessly from the banks of Lake Nasser and Aswan straight to your Red Sea diving retreat in Marsa Alam.',
    highlights: [
      'Complimentary "Meet & Greet" service',
      'Experienced long-distance desert driver',
      'Chilled bottled water & refreshing AC',
      'Door-to-door transfer without airport delays'
    ],
    imageUrl: 'https://images.unsplash.com/photo-1510414842594-a61c69b5ae57?auto=format&fit=crop&w=600&q=70',
    sedanPrice: { oneWay: 135 },
    luxuryPrice: { oneWay: 145 },
    // HiAce Van disabled/not listed for this route as specified
    allowRoundTrip: false
  },

  // ==========================================
  // ROUTE 5: Luxor ↔ Cairo (One-Way Only)
  // ==========================================
  {
    id: 'luxor-cairo',
    slug: 'luxor-cairo',
    category: 'intercity',
    title: 'Luxor ↔ Cairo',
    pickup: 'Luxor (City / Hotel / Airport)',
    dropoff: 'Cairo / Giza (Hotel / Airport / Pyramids)',
    duration: '8 - 9 hrs',
    distance: '650 km eastern desert expressway',
    badge: 'VIP Long Distance',
    description: 'Exclusive private long-distance chauffeured transfer from Upper Egypt straight to the capital Cairo or Giza Pyramids.',
    highlights: [
      'Complimentary "Meet & Greet" service',
      'Avoid crowded airports and train stations',
      'Flexible breaks for coffee, lunch & stretching',
      'VIP Toyota HiAce or Luxury sedan'
    ],
    imageUrl: 'https://images.unsplash.com/photo-1503177119275-0aa32b3a9368?auto=format&fit=crop&w=600&q=70',
    sedanPrice: { oneWay: 160 },
    luxuryPrice: { oneWay: 170 },
    hiacePrice: { oneWay: 177 },
    allowRoundTrip: false
  },

  // ==========================================
  // AIRPORT TRANSFERS
  // ==========================================
  {
    id: 'aswan-airport',
    slug: 'aswan-airport',
    category: 'airport',
    title: 'Aswan International Airport (ASW) ↔ City',
    pickup: 'Aswan Airport (ASW) / Aswan City Hotel',
    dropoff: 'Aswan City Hotel / Aswan Airport (ASW)',
    duration: '30 - 45 min',
    distance: '20 km airport express',
    badge: 'Airport Transfer',
    description: 'Hassle-free airport arrival and departure transfer with guaranteed personal greeting at the terminal.',
    highlights: [
      'Complimentary "Meet & Greet" with personalized name sign',
      'Flight tracking for automatic delay adjustment',
      'Luggage assistance & escort to modern AC vehicle',
      'Direct hotel or Nile cruise drop-off'
    ],
    imageUrl: 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=600&q=70',
    sedanPrice: { oneWay: 10 },
    hiacePrice: { oneWay: 15 },
    allowRoundTrip: false
  },
  {
    id: 'luxor-airport',
    slug: 'luxor-airport',
    category: 'airport',
    title: 'Luxor International Airport (LXR) ↔ City',
    pickup: 'Luxor Airport (LXR) / Luxor Hotel / Cruise',
    dropoff: 'Luxor Hotel / Cruise / Luxor Airport (LXR)',
    duration: '20 - 30 min',
    distance: '15 km airport link',
    badge: 'Airport Transfer',
    description: 'Skip the taxi haggling at Luxor Airport. Your personal Submarina Trips chauffeur awaits inside the arrival hall with your name on a signboard.',
    highlights: [
      'Complimentary "Meet & Greet" with personalized name sign',
      'Zero waiting time upon flight landing',
      'Air-conditioned clean modern car or HiAce van',
      'Fixed cash price with no airport surcharges'
    ],
    imageUrl: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=600&q=70',
    sedanPrice: { oneWay: 10 },
    hiacePrice: { oneWay: 15 },
    allowRoundTrip: false
  },
  {
    id: 'hurghada-airport',
    slug: 'hurghada-airport',
    category: 'airport',
    title: 'Hurghada International Airport (HRG) ↔ City',
    pickup: 'Hurghada Airport (HRG) / Resort',
    dropoff: 'Hurghada City / Resort / HRG Airport',
    duration: '20 - 35 min',
    distance: '18 km airport link',
    badge: 'Airport Transfer',
    description: 'Relaxed VIP airport transfer to your Hurghada, Sahl Hasheesh, or El Gouna resort with personal chauffeur greeting.',
    highlights: [
      'Complimentary "Meet & Greet" with personalized name sign',
      'Terminal greeting at arrival hall exit',
      'Direct hotel check-in drop-off',
      'Chilled water bottles and ice-cold AC'
    ],
    imageUrl: 'https://images.unsplash.com/photo-1569154941061-e231b4725ef1?auto=format&fit=crop&w=600&q=70',
    sedanPrice: { oneWay: 10 },
    hiacePrice: { oneWay: 15 },
    allowRoundTrip: false
  },

  // ==========================================
  // SPECIAL OVER-DAY EXCURSIONS & TOURS
  // ==========================================
  {
    id: 'hurghada-luxor-day-trip',
    slug: 'hurghada-luxor-day-trip',
    category: 'excursion',
    title: 'Hurghada to Luxor Full-Day Excursion',
    pickup: 'Hurghada / El Gouna Hotel',
    dropoff: 'Hurghada / El Gouna Hotel (Round-Trip)',
    duration: 'Full Day (14 - 16 hrs total)',
    distance: 'Round-trip 620 km all-inclusive private day tour',
    badge: 'Best Seller · Over-Day Tour',
    description: 'The ultimate day excursion from the Red Sea to Luxor. Travel in a private air-conditioned Sedan to explore Egypt’s grandest monuments and return the same evening.',
    highlights: [
      'Vehicle Included: Private Sedan Car',
      'All-inclusive private transfer for the full day',
      'Karnak Temple & Luxor Temple visits',
      'Valley of the Kings, Medinet Habu & Colossi of Memnon',
      'Personal chauffeur waits while you tour at your own pace'
    ],
    landmarks: [
      'Karnak Temple',
      'Valley of the Kings',
      'Medinet Habu (Temple of Ramesses III)',
      'Luxor Temple',
      'Colossi of Memnon'
    ],
    imageUrl: 'https://images.unsplash.com/photo-1568322445389-f64ac2515020?auto=format&fit=crop&w=600&q=70',
    sedanPrice: { oneWay: 140, roundTrip: 140 },
    allowRoundTrip: true
  },
  {
    id: 'luxor-over-day-tour',
    slug: 'luxor-over-day-tour',
    category: 'excursion',
    title: 'Luxor Over-Day Tour',
    pickup: 'Luxor Hotel / Nile Cruise',
    dropoff: 'Luxor Hotel / Nile Cruise',
    duration: 'Full Day (6 - 8 hrs)',
    distance: 'Full sightseeing circuit across East & West Banks',
    badge: 'Classic Sightseeing',
    description: 'Comprehensive full-day private sightseeing tour inside Luxor with your dedicated vehicle and chauffeur waiting at every site.',
    highlights: [
      'Full-day private chauffeured car at your disposal',
      'East & West Bank monuments on your schedule',
      'Zero rush, no commercial tour group pressure',
      'Cold bottled water and phone charging inside vehicle'
    ],
    landmarks: [
      'Valley of the Kings & Hatshepsut',
      'Karnak Temple & Luxor Temple',
      'Colossi of Memnon & Medinet Habu'
    ],
    imageUrl: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=600&q=70',
    sedanPrice: { oneWay: 39, roundTrip: 39 },
    allowRoundTrip: false
  },
  {
    id: 'aswan-over-day-tour',
    slug: 'aswan-over-day-tour',
    category: 'excursion',
    title: 'Aswan Over-Day Tour',
    pickup: 'Aswan Hotel / Nile Cruise',
    dropoff: 'Aswan Hotel / Nile Cruise',
    duration: 'Full Day (6 - 7 hrs)',
    distance: 'City & landmark tour',
    badge: 'Nile Wonder',
    description: 'Full-day private sightseeing tour inside Aswan: explore Philae Temple of Isis, the High Dam, Unfinished Obelisk, and scenic Nile corniche.',
    highlights: [
      'Private car and professional local driver all day',
      'Visits to Philae Island dock, High Dam & Obelisk',
      'Relaxed pace tailored to your preferences',
      'Pay cash on drop-off in USD'
    ],
    landmarks: [
      'Philae Temple of Isis',
      'Aswan High Dam & Lake Nasser',
      'Unfinished Obelisk & Nile Corniche'
    ],
    imageUrl: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=600&q=70',
    sedanPrice: { oneWay: 50, roundTrip: 50 },
    allowRoundTrip: false
  },
  {
    id: 'luxor-aswan-temple-route',
    slug: 'luxor-aswan-temple-route',
    category: 'excursion',
    title: 'Luxor to Aswan Sightseeing Transfer (Temple Route)',
    pickup: 'Luxor Hotel / Nile Cruise',
    dropoff: 'Aswan Hotel / Nile Cruise',
    duration: 'Full Day (~7 - 8 hrs)',
    distance: '240 km overland with temple stops',
    badge: 'Temple Route',
    description: 'The premier sightseeing overland journey between Luxor and Aswan with dedicated stops to explore ancient wonders along the way.',
    highlights: [
      'Temple stops: Esna Temple, Edfu Temple & Kom Ombo Temple',
      'Driver waits patiently while you explore the temples',
      'Luggage safely guarded in vehicle during visits',
      'Direct hotel or cruise drop-off in Aswan'
    ],
    landmarks: [
      'Esna Temple',
      'Edfu Temple (Horus)',
      'Kom Ombo Temple (Sobek & Haroeris)'
    ],
    imageUrl: 'https://images.unsplash.com/photo-1539650116574-8efeb43e2750?auto=format&fit=crop&w=600&q=70',
    sedanPrice: { oneWay: 79, roundTrip: 79 },
    allowRoundTrip: false
  },
  {
    id: 'luxor-hot-air-balloon',
    slug: 'luxor-hot-air-balloon',
    category: 'excursion',
    title: 'Luxor Sunrise Hot Air Balloon Experience',
    pickup: 'Any Luxor Hotel or Nile Cruise (Dawn)',
    dropoff: 'Any Luxor Hotel or Nile Cruise',
    duration: '3 hrs (Flight 45-60 min)',
    distance: 'Sunrise flight over Luxor West Bank',
    badge: 'Top Experience',
    description: 'Magical sunrise hot air balloon flight drifting peacefully over Luxor’s West Bank, Valley of the Kings, and the Nile.',
    landmarks: [
      'Valley of the Kings (Aerial View)',
      'Temple of Hatshepsut & West Bank Cliffs',
      'Nile River & Ancient Thebes at Sunrise'
    ],
    highlights: [
      'Round-trip private hotel/cruise transfers included',
      'Pre-flight tea, coffee & morning refreshments',
      '45–60 min sunrise flight with panoramic temple views',
      'Certified flight captain & commemorative flight certificate'
    ],
    imageUrl: 'https://images.unsplash.com/photo-1506197603052-3cc9c3a201bd?auto=format&fit=crop&w=600&q=70',
    sedanPrice: { oneWay: 70 },
    isPerPerson: true,
    perPersonRate: 70,
    allowRoundTrip: false
  }
]

