export interface TripCard {
  id: string
  slug: string
  title: string
  pickup: string
  dropoff: string
  duration: string
  distance: string
  est_price_egp: number
  badge?: string
  description: string
  highlights: string[]
  imageUrl: string
}

export const POPULAR_TRIPS: TripCard[] = [
  {
    id: 'valley-of-the-kings',
    slug: 'valley-of-the-kings',
    title: 'West Bank & Valley of the Kings',
    pickup: 'Luxor (Hotel / Nile Cruise)',
    dropoff: 'West Bank Monuments',
    duration: 'Full Day (5-6 hrs)',
    distance: 'Flexible local',
    est_price_egp: 1200,
    badge: 'Must-See',
    description: 'Explore the tombs of the Pharaohs, Queen Hatshepsut Temple, and the Colossi of Memnon at your own relaxed pace.',
    highlights: ['Valley of the Kings', 'Hatshepsut Temple', 'Colossi of Memnon', 'Wait-and-return included'],
    imageUrl: 'https://images.unsplash.com/photo-1568322445389-f64ac2515020?auto=format&fit=crop&w=480&q=50'
  },
  {
    id: 'aswan-edfu-kom-ombo',
    slug: 'aswan-edfu-kom-ombo',
    title: 'Luxor to Aswan (via Edfu & Kom Ombo)',
    pickup: 'Luxor Hotel / Cruise',
    dropoff: 'Aswan Hotel / Airport',
    duration: 'Full Day (~7-8 hrs)',
    distance: '240 km scenic drive',
    est_price_egp: 2800,
    badge: 'Top Rated',
    description: 'The premier overland journey between Upper Egypt gems, with plenty of time to explore the Horus and Crocodile temples.',
    highlights: ['Temple of Horus (Edfu)', 'Temple of Kom Ombo', 'Luggage securely kept in car', 'Door-to-door drop in Aswan'],
    imageUrl: 'https://images.unsplash.com/photo-1539650116574-8efeb43e2750?auto=format&fit=crop&w=480&q=50'
  },
  {
    id: 'hurghada',
    slug: 'hurghada',
    title: 'Luxor to Hurghada & Red Sea',
    pickup: 'Luxor city / airport',
    dropoff: 'Hurghada / El Gouna resort',
    duration: '4.5 - 5 hrs',
    distance: '310 km desert highway',
    est_price_egp: 3000,
    badge: 'Intercity',
    description: 'Smooth, safe desert crossing from the ancient temples straight to your beach resort in Hurghada or El Gouna.',
    highlights: ['Direct resort drop-off', 'Safe desert highway route', 'Rest stops for coffee & snacks', 'Spacious AC comfort'],
    imageUrl: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=480&q=50'
  },
  {
    id: 'karnak-luxor-temple',
    slug: 'karnak-luxor-temple',
    title: 'East Bank: Karnak & Luxor Temples',
    pickup: 'Luxor Hotel / Cruise',
    dropoff: 'East Bank Temples',
    duration: 'Half Day (3-4 hrs)',
    distance: 'Local city tour',
    est_price_egp: 800,
    badge: 'Classic',
    description: 'Marvel at the Avenue of Sphinxes and the towering Hypostyle Hall of Karnak, followed by sunset at Luxor Temple.',
    highlights: ['Karnak Hypostyle Hall', 'Luxor Temple by night', 'Nile Corniche cruise wait', 'Flexible pickup timings'],
    imageUrl: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=480&q=50'
  },
  {
    id: 'cairo-long-distance',
    slug: 'cairo-long-distance',
    title: 'Luxor to Cairo / Giza Pyramids',
    pickup: 'Luxor',
    dropoff: 'Cairo / Giza (Hotel / Airport)',
    duration: 'Full Day (~8-9 hrs)',
    distance: '650 km express route',
    est_price_egp: 7500,
    badge: 'VIP Long Distance',
    description: 'Private long-distance door-to-door vehicle transfer from Luxor all the way to Cairo or the Great Pyramids.',
    highlights: ['Direct hotel-to-hotel', 'Skip crowded trains/buses', 'Experienced long-distance driver', 'Flexible rest breaks'],
    imageUrl: 'https://images.unsplash.com/photo-1503177119275-0aa32b3a9368?auto=format&fit=crop&w=480&q=50'
  },
  {
    id: 'dendera-abydos',
    slug: 'dendera-abydos',
    title: 'Dendera & Abydos Sacred Temples',
    pickup: 'Luxor',
    dropoff: 'Dendera & Abydos Temples',
    duration: 'Full Day (7 hrs)',
    distance: '140 km north of Luxor',
    est_price_egp: 1800,
    badge: 'Off the Beaten Path',
    description: 'Visit Egypt’s most breathtaking vibrant temple ceilings at Hathor Temple in Dendera and the mystical temple of Osiris in Abydos.',
    highlights: ['Vivid blue astrological ceiling', 'Crypts of Hathor', 'Cenotaph of Seti I at Abydos', 'Quiet, uncrowded atmosphere'],
    imageUrl: 'https://images.unsplash.com/photo-1566192091743-5966a6079984?auto=format&fit=crop&w=480&q=50'
  },
  {
    id: 'marsa-alam',
    slug: 'marsa-alam',
    title: 'Luxor to Marsa Alam & Port Ghalib',
    pickup: 'Luxor',
    dropoff: 'Marsa Alam Diving Resorts',
    duration: '5 - 5.5 hrs',
    distance: '360 km scenic road',
    est_price_egp: 3500,
    badge: 'Coastal Transfer',
    description: 'Scenic journey from the Nile valley across the Eastern Desert directly to your coral reef diving resort in Marsa Alam.',
    highlights: ['Port Ghalib & South Red Sea', 'Private comfortable van', 'Door-to-door resort check-in', 'Luggage capacity for diving gear'],
    imageUrl: 'https://images.unsplash.com/photo-1544551763-77ef2d0cf967?auto=format&fit=crop&w=640&q=65'
  },
  {
    id: 'airport-transfer',
    slug: 'airport-transfer',
    title: 'Luxor Airport & Railway Station Transfer',
    pickup: 'Luxor International Airport (LXR)',
    dropoff: 'Any Luxor Hotel / Nile Cruise',
    duration: '30 - 45 mins',
    distance: 'Door-to-door',
    est_price_egp: 400,
    badge: 'Quick & Easy',
    description: 'Stress-free arrival. Captain Mostafa awaits you at arrivals holding a greeting sign with your name. Zero taxi haggling.',
    highlights: ['Name sign greeting at arrivals', 'Flight monitoring for delays', 'Luggage assistance', 'Direct to hotel or cruise boat'],
    imageUrl: 'https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?auto=format&fit=crop&w=640&q=65'
  }
]

export interface Review {
  id: string
  name: string
  country: string
  flag: string
  date: string
  trip: string
  rating: number
  text: string
  verified: boolean
}

export const REVIEWS: Review[] = [
  {
    id: '1',
    name: 'Sophie & Liam Turner',
    country: 'United Kingdom',
    flag: '🇬🇧',
    date: 'October 2026',
    trip: 'Luxor to Aswan via Edfu & Kom Ombo',
    rating: 5,
    text: 'Mostafa was the highlight of our entire trip to Egypt! He arrived 10 minutes early at our hotel, his car was spotless with freezing cold AC, and he is the kindest gentleman. The temple stops at Edfu and Kom Ombo were unhurried. Best private driver in Luxor!',
    verified: true
  },
  {
    id: '2',
    name: 'Mark Henderson & Family',
    country: 'United States',
    flag: '🇺🇸',
    date: 'November 2026',
    trip: 'West Bank & Valley of the Kings',
    rating: 5,
    text: 'We were traveling with two teenagers and needed someone dependable. Mostafa drove with extreme care, gave us cold bottles of water, and waited patiently while we visited Tutankhamun’s tomb. Zero haggling and no commission shops. 10/10.',
    verified: true
  },
  {
    id: '3',
    name: 'Dr. Katharina Weber',
    country: 'Germany',
    flag: '🇩🇪',
    date: 'September 2026',
    trip: 'Luxor to Hurghada Beach Resort',
    rating: 5,
    text: 'As a solo female traveler, safety and reliability were my #1 priority. Mostafa is polite, respectful, and an expert driver on the desert highway. We paid in cash at our hotel in Hurghada as agreed. Highly recommended to all European tourists.',
    verified: true
  },
  {
    id: '4',
    name: 'Alessandro & Chiara Rossi',
    country: 'Italy',
    flag: '🇮🇹',
    date: 'November 2026',
    trip: 'Dendera & Abydos Day Trip',
    rating: 5,
    text: 'Dendera was magical and Mostafa made the entire day so relaxing. Great music, phone chargers in the car, and genuine warmth. Do not hesitate to book him over tourist buses!',
    verified: true
  }
]

