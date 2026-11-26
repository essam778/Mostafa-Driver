import type { VehicleType, TripType } from '../data/trips'
import type { Destination } from './types'

export interface VehiclePriceOffer {
  oneWay: number
  roundTrip?: number
}

export interface TripPricingOffer {
  perPerson: number | null
  vehicles: {
    sedan?: VehiclePriceOffer
    luxury?: VehiclePriceOffer
    hiace?: VehiclePriceOffer
  }
}

/**
 * Coerces a numeric value.
 * Returns a positive finite number, or null if missing, <= 0, or non-finite.
 */
function cleanPrice(val: unknown): number | null {
  if (val == null || val === '') return null
  const num = Number(val)
  return Number.isFinite(num) && num > 0 ? num : null
}

/**
 * Derives the active pricing offer from a Destination database row.
 * Rules:
 * - A NULL or <= 0 price means NOT offered.
 * - If per_person_price_usd > 0, the route is per-person (vehicles are ignored).
 * - A vehicle is available on a route only if its one-way price > 0.
 * - Round-trip is offered for a vehicle only if that vehicle's round-trip price > 0 (and one-way is set).
 */
export function getTripPricingOffer(row?: Partial<Destination> | null): TripPricingOffer {
  if (!row) {
    return { perPerson: null, vehicles: {} }
  }

  const perPerson = cleanPrice(row.per_person_price_usd)
  if (perPerson != null) {
    return {
      perPerson,
      vehicles: {},
    }
  }

  const vehicles: TripPricingOffer['vehicles'] = {}

  // Sedan
  const sedanOneWay = cleanPrice(row.price_usd)
  if (sedanOneWay != null) {
    const sedanRt = cleanPrice(row.roundtrip_price_usd)
    vehicles.sedan = {
      oneWay: sedanOneWay,
      ...(sedanRt != null ? { roundTrip: sedanRt } : {}),
    }
  }

  // Luxury
  const luxuryOneWay = cleanPrice(row.luxury_price_usd)
  if (luxuryOneWay != null) {
    const luxuryRt = cleanPrice(row.luxury_roundtrip_price_usd)
    vehicles.luxury = {
      oneWay: luxuryOneWay,
      ...(luxuryRt != null ? { roundTrip: luxuryRt } : {}),
    }
  }

  // HiAce
  const hiaceOneWay = cleanPrice(row.hiace_price_usd)
  if (hiaceOneWay != null) {
    const hiaceRt = cleanPrice(row.hiace_roundtrip_price_usd)
    vehicles.hiace = {
      oneWay: hiaceOneWay,
      ...(hiaceRt != null ? { roundTrip: hiaceRt } : {}),
    }
  }

  return {
    perPerson: null,
    vehicles,
  }
}

/**
 * Returns whether an offer has at least one bookable option.
 */
export function isBookable(offer: TripPricingOffer): boolean {
  if (offer.perPerson != null && offer.perPerson > 0) return true
  return Boolean(
    offer.vehicles.sedan?.oneWay ||
    offer.vehicles.luxury?.oneWay ||
    offer.vehicles.hiace?.oneWay
  )
}

/**
 * Returns the lowest available one-way vehicle price, or the per-person price.
 * Returns null if the trip is not bookable.
 */
export function fromPrice(offer: TripPricingOffer): number | null {
  if (offer.perPerson != null && offer.perPerson > 0) {
    return offer.perPerson
  }

  const oneWays: number[] = []
  if (offer.vehicles.sedan?.oneWay) oneWays.push(offer.vehicles.sedan.oneWay)
  if (offer.vehicles.luxury?.oneWay) oneWays.push(offer.vehicles.luxury.oneWay)
  if (offer.vehicles.hiace?.oneWay) oneWays.push(offer.vehicles.hiace.oneWay)

  if (oneWays.length === 0) return null
  return Math.min(...oneWays)
}

/**
 * Computes the exact price for a given selection.
 * Mirrors the server-side create_booking RPC formula.
 */
export function priceFor(
  offer: TripPricingOffer,
  vehicle: VehicleType,
  tripType: TripType,
  passengers: number
): number | null {
  if (offer.perPerson != null && offer.perPerson > 0) {
    const count = Math.max(1, Math.floor(passengers || 1))
    return offer.perPerson * count
  }

  const v = offer.vehicles[vehicle]
  if (!v || !v.oneWay) return null

  if (tripType === 'round-trip') {
    return v.roundTrip && v.roundTrip > 0 ? v.roundTrip : null
  }

  return v.oneWay
}

/**
 * Returns available vehicles in fixed order: sedan, luxury, hiace.
 * Returns empty array for per-person routes.
 */
export function availableVehicles(offer: TripPricingOffer): VehicleType[] {
  if (offer.perPerson != null && offer.perPerson > 0) {
    return []
  }

  const list: VehicleType[] = []
  if (offer.vehicles.sedan?.oneWay) list.push('sedan')
  if (offer.vehicles.luxury?.oneWay) list.push('luxury')
  if (offer.vehicles.hiace?.oneWay) list.push('hiace')
  return list
}

/**
 * Returns available trip types for a vehicle.
 * If per-person, returns ['one-way'].
 * If round-trip is priced for this vehicle, returns ['one-way', 'round-trip']; otherwise ['one-way'].
 * If vehicle is missing/unavailable, returns [].
 */
export function availableTripTypes(
  offer: TripPricingOffer,
  vehicle?: VehicleType | null
): TripType[] {
  if (offer.perPerson != null && offer.perPerson > 0) {
    return ['one-way']
  }

  if (!vehicle) return []
  const v = offer.vehicles[vehicle]
  if (!v || !v.oneWay) return []

  if (v.roundTrip && v.roundTrip > 0) {
    return ['one-way', 'round-trip']
  }
  return ['one-way']
}

/**
 * Strict passenger capacity limits per vehicle type.
 * - sedan: max 3 passengers
 * - luxury: max 3 passengers
 * - hiace: max 15 passengers
 */
export const VEHICLE_CAPACITY: Record<VehicleType, number> = {
  sedan: 3,
  luxury: 3,
  hiace: 15,
}

/**
 * Calculates display-only strikethrough anchor price before discount.
 * When discountPercent is between 1 and 90:
 * Returns Math.round(activePriceUsd / (1 - discountPercent / 100)).
 * Otherwise returns null.
 */
export function getAnchorPriceUsd(
  activePriceUsd: number,
  discountPercent?: number | null,
  originalPriceUsd?: number | null
): number | null {
  if (!Number.isFinite(activePriceUsd) || activePriceUsd <= 0) {
    return null
  }

  if (originalPriceUsd != null) {
    return Number.isFinite(originalPriceUsd) && originalPriceUsd > activePriceUsd
      ? originalPriceUsd
      : null
  }

  if (
    discountPercent == null ||
    !Number.isFinite(discountPercent) ||
    discountPercent < 1 ||
    discountPercent > 90
  ) return null

  return Math.round(activePriceUsd / (1 - discountPercent / 100))
}

/**
 * Resolves the display badge label for a promotional discount.
 * Returns customBadge if specified, otherwise "{discountPercent}% OFF", or null if no discount.
 */
export function getDiscountBadgeLabel(
  discountPercent?: number | null,
  customBadge?: string | null,
  defaultTemplate = '{percent}% OFF'
): string | null {
  if (customBadge && customBadge.trim()) {
    return customBadge.trim()
  }
  if (discountPercent != null && Number.isFinite(discountPercent) && discountPercent >= 1 && discountPercent <= 90) {
    return defaultTemplate.replace('{percent}', String(Math.round(discountPercent)))
  }
  return null
}
