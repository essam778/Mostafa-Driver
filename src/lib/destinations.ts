import { STATIC_TRIPS, type TripCard, type TripCategory } from '../data/trips'
import type { Destination } from './types'
import {
  getTripPricingOffer,
  isBookable,
  fromPrice,
  type TripPricingOffer,
} from './tripPricing'

/**
 * Checks whether a destination slug represents an internal gallery photo row.
 */
export function isPhotoDestination(slug?: string | null): boolean {
  if (!slug) return false
  return slug.startsWith('tourist-photo-') || slug.startsWith('fleet-photo-')
}

/**
 * Filters a list of destinations to active, non-photo routes.
 */
export function filterActiveDestinations(destinations: Destination[]): Destination[] {
  return destinations.filter((d) => d.is_active !== false && !isPhotoDestination(d.slug))
}

/**
 * Builds a unified TripCard strictly from a DB destination row.
 * Non-price content (highlights, landmarks, curated translations) is matched by slug === STATIC_TRIPS id.
 * Prices and bookability come ONLY from the database row.
 */
export function buildTripCard(dest: Destination): TripCard {
  const staticFound = STATIC_TRIPS.find(
    (st) => st.slug === dest.slug || st.id === dest.slug
  )

  const pricing: TripPricingOffer = getTripPricingOffer(dest)
  const bookable = isBookable(pricing)
  const startingPrice = fromPrice(pricing)

  const category = (dest.category || staticFound?.category || 'intercity') as TripCategory
  const isAirport = category === 'airport'
  const isExcursion = category === 'excursion'

  const pickup =
    dest.pickup_default ||
    staticFound?.pickup ||
    dest.name?.split('↔')[0]?.trim() ||
    dest.name ||
    'Luxor'

  const dropoff =
    dest.dropoff_default ||
    staticFound?.dropoff ||
    dest.name?.split('↔')[1]?.trim() ||
    dest.name ||
    'Destination'

  const hasRoundTrip = Boolean(
    pricing.vehicles.sedan?.roundTrip ||
    pricing.vehicles.luxury?.roundTrip ||
    pricing.vehicles.hiace?.roundTrip
  )

  return {
    id: dest.slug || staticFound?.id || 'custom-trip',
    slug: dest.slug || staticFound?.slug || 'custom-trip',
    dbId: dest.id,
    title: dest.name || staticFound?.title || 'Private Egypt Transfer',
    description: dest.description || staticFound?.description || '',
    category,
    imageUrl: dest.image_url || staticFound?.imageUrl || '/images/hero-1.webp',
    badge:
      dest.badge ||
      staticFound?.badge ||
      (isAirport ? 'Airport Transfer' : isExcursion ? 'VIP Excursion' : 'Popular Route'),
    originalPriceUsd: dest.original_price_usd ?? null,
    discountPercent: dest.discount_percent ?? null,
    discountBadge: dest.discount_badge ?? null,
    duration: dest.duration || staticFound?.duration || 'Flexible',
    distance: dest.distance || staticFound?.distance || 'Scenic transfer',
    pickup,
    dropoff,
    highlights:
      dest.highlights && dest.highlights.length > 0
        ? dest.highlights
        : staticFound?.highlights || [
            'Complimentary "Meet & Greet"',
            'Freezing air conditioning & chilled bottled water',
            'Licensed executive chauffeur',
            'Door-to-door private hotel transfer',
          ],
    landmarks: staticFound?.landmarks || [],
    translations: dest.translations || staticFound?.translations,
    // Pricing & Availability from DB only
    pricing,
    isBookable: bookable,
    fromPrice: startingPrice,
    isPerPerson: pricing.perPerson != null && pricing.perPerson > 0,
    perPersonRate: pricing.perPerson ?? undefined,
    allowRoundTrip: hasRoundTrip,
    sedanPrice: {
      oneWay: pricing.vehicles.sedan?.oneWay ?? 0,
      roundTrip: pricing.vehicles.sedan?.roundTrip,
    },
    luxuryPrice: pricing.vehicles.luxury
      ? {
          oneWay: pricing.vehicles.luxury.oneWay,
          roundTrip: pricing.vehicles.luxury.roundTrip,
        }
      : undefined,
    hiacePrice: pricing.vehicles.hiace
      ? {
          oneWay: pricing.vehicles.hiace.oneWay,
          roundTrip: pricing.vehicles.hiace.roundTrip,
        }
      : undefined,
  }
}
