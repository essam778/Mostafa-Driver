import { describe, it, expect } from 'vitest'
import {
  getTripPricingOffer,
  isBookable,
  fromPrice,
  priceFor,
  availableVehicles,
  availableTripTypes,
  VEHICLE_CAPACITY,
  getAnchorPriceUsd,
  getDiscountBadgeLabel,
} from '../lib/tripPricing'

describe('tripPricing helper', () => {
  it('1. all vehicles available with one-way and round-trip', () => {
    const offer = getTripPricingOffer({
      price_usd: 53,
      roundtrip_price_usd: 85,
      luxury_price_usd: 65,
      luxury_roundtrip_price_usd: 100,
      hiace_price_usd: 75,
      hiace_roundtrip_price_usd: 110,
    })

    expect(isBookable(offer)).toBe(true)
    expect(availableVehicles(offer)).toEqual(['sedan', 'luxury', 'hiace'])
    expect(fromPrice(offer)).toBe(53)
    expect(priceFor(offer, 'sedan', 'one-way', 1)).toBe(53)
    expect(priceFor(offer, 'sedan', 'round-trip', 1)).toBe(85)
    expect(priceFor(offer, 'luxury', 'round-trip', 2)).toBe(100)
    expect(priceFor(offer, 'hiace', 'round-trip', 5)).toBe(110)
    expect(availableTripTypes(offer, 'sedan')).toEqual(['one-way', 'round-trip'])
  })

  it('2. only hiace offered (sedan and luxury are null/0)', () => {
    const offer = getTripPricingOffer({
      price_usd: null,
      roundtrip_price_usd: null,
      luxury_price_usd: 0,
      hiace_price_usd: 65,
      hiace_roundtrip_price_usd: 100,
    })

    expect(isBookable(offer)).toBe(true)
    expect(availableVehicles(offer)).toEqual(['hiace'])
    expect(fromPrice(offer)).toBe(65)
    expect(priceFor(offer, 'sedan', 'one-way', 1)).toBeNull()
    expect(priceFor(offer, 'hiace', 'one-way', 1)).toBe(65)
    expect(priceFor(offer, 'hiace', 'round-trip', 1)).toBe(100)
    expect(availableTripTypes(offer, 'sedan')).toEqual([])
    expect(availableTripTypes(offer, 'hiace')).toEqual(['one-way', 'round-trip'])
  })

  it('3. only sedan offered (one-way only, no round-trip)', () => {
    const offer = getTripPricingOffer({
      price_usd: 50,
      roundtrip_price_usd: null,
      luxury_price_usd: null,
      hiace_price_usd: null,
    })

    expect(isBookable(offer)).toBe(true)
    expect(availableVehicles(offer)).toEqual(['sedan'])
    expect(fromPrice(offer)).toBe(50)
    expect(priceFor(offer, 'sedan', 'one-way', 2)).toBe(50)
    expect(priceFor(offer, 'sedan', 'round-trip', 2)).toBeNull()
    expect(availableTripTypes(offer, 'sedan')).toEqual(['one-way'])
  })

  it('4. per-person route calculates perPerson x passengers', () => {
    const offer = getTripPricingOffer({
      per_person_price_usd: 70,
      price_usd: 53, // should be ignored when per-person is active
      luxury_price_usd: 65,
    })

    expect(offer.perPerson).toBe(70)
    expect(offer.vehicles).toEqual({})
    expect(isBookable(offer)).toBe(true)
    expect(availableVehicles(offer)).toEqual([])
    expect(fromPrice(offer)).toBe(70)
    expect(priceFor(offer, 'sedan', 'one-way', 1)).toBe(70)
    expect(priceFor(offer, 'sedan', 'one-way', 3)).toBe(210)
    expect(priceFor(offer, 'sedan', 'round-trip', 2)).toBe(140)
    expect(availableTripTypes(offer, 'sedan')).toEqual(['one-way'])
  })

  it('5. round-trip only on one vehicle (e.g. hiace has RT, sedan only OW)', () => {
    const offer = getTripPricingOffer({
      price_usd: 50,
      roundtrip_price_usd: null,
      hiace_price_usd: 70,
      hiace_roundtrip_price_usd: 120,
    })

    expect(availableTripTypes(offer, 'sedan')).toEqual(['one-way'])
    expect(availableTripTypes(offer, 'hiace')).toEqual(['one-way', 'round-trip'])
    expect(priceFor(offer, 'sedan', 'round-trip', 1)).toBeNull()
    expect(priceFor(offer, 'hiace', 'round-trip', 1)).toBe(120)
  })

  it('6. handles NULL, 0, negative, and NaN values gracefully', () => {
    const offer = getTripPricingOffer({
      price_usd: -50,
      roundtrip_price_usd: 0,
      luxury_price_usd: NaN as any,
      hiace_price_usd: null,
    })

    expect(offer.vehicles).toEqual({})
    expect(isBookable(offer)).toBe(false)
    expect(fromPrice(offer)).toBeNull()
    expect(availableVehicles(offer)).toEqual([])
    expect(priceFor(offer, 'sedan', 'one-way', 1)).toBeNull()
  })

  it('7. parses string numbers correctly (e.g. "53.00", "85")', () => {
    const offer = getTripPricingOffer({
      price_usd: '53.00' as any,
      roundtrip_price_usd: '85' as any,
    })

    expect(offer.vehicles.sedan).toEqual({ oneWay: 53, roundTrip: 85 })
    expect(fromPrice(offer)).toBe(53)
    expect(priceFor(offer, 'sedan', 'round-trip', 1)).toBe(85)
  })

  it('8. completely unbookable route when all price fields are missing or empty', () => {
    const offer = getTripPricingOffer(null)
    expect(isBookable(offer)).toBe(false)
    expect(fromPrice(offer)).toBeNull()
    expect(availableVehicles(offer)).toEqual([])
    expect(availableTripTypes(offer, 'sedan')).toEqual([])
  })

  it('9. per-person takes precedence over vehicle columns and ignores vehicles', () => {
    const offer = getTripPricingOffer({
      per_person_price_usd: 45,
      price_usd: 100,
      luxury_price_usd: 120,
      hiace_price_usd: 140,
    })

    expect(offer.perPerson).toBe(45)
    expect(offer.vehicles).toEqual({})
    expect(availableVehicles(offer)).toEqual([])
    expect(fromPrice(offer)).toBe(45)
    expect(priceFor(offer, 'sedan', 'one-way', 4)).toBe(180)
  })

  it('10. vehicle with round-trip set but one-way missing/0 is treated as unavailable', () => {
    const offer = getTripPricingOffer({
      price_usd: null,
      roundtrip_price_usd: 85, // round-trip without one-way is invalid
      luxury_price_usd: 65,
    })

    expect(offer.vehicles.sedan).toBeUndefined()
    expect(availableVehicles(offer)).toEqual(['luxury'])
    expect(priceFor(offer, 'sedan', 'round-trip', 1)).toBeNull()
    expect(priceFor(offer, 'luxury', 'one-way', 1)).toBe(65)
  })

  it('11. fromPrice selects the lowest one-way price across available vehicles', () => {
    const offer = getTripPricingOffer({
      price_usd: 80,
      luxury_price_usd: 120,
      hiace_price_usd: 60, // hiace is cheaper
    })

    expect(fromPrice(offer)).toBe(60)
  })

  it('12. priceFor returns null for unoffered vehicle or non-positive passenger count defaults to 1', () => {
    const offer = getTripPricingOffer({
      price_usd: 50,
      per_person_price_usd: 25,
    })

    // Per person with passenger 0 defaults to 1 passenger
    expect(priceFor(offer, 'sedan', 'one-way', 0)).toBe(25)
  })

  it('calculates display-only anchors from each active vehicle and trip price', () => {
    expect(VEHICLE_CAPACITY).toEqual({ sedan: 3, luxury: 3, hiace: 15 })

    const offer = getTripPricingOffer({
      price_usd: 90,
      roundtrip_price_usd: 180,
      luxury_price_usd: 120,
      luxury_roundtrip_price_usd: 225,
      hiace_price_usd: 150,
      hiace_roundtrip_price_usd: 270,
    })

    expect(getAnchorPriceUsd(90, 10)).toBe(100)
    expect(getAnchorPriceUsd(priceFor(offer, 'sedan', 'one-way', 1) ?? 0, 10)).toBe(100)
    expect(getAnchorPriceUsd(priceFor(offer, 'luxury', 'one-way', 1) ?? 0, 10)).toBe(133)
    expect(getAnchorPriceUsd(priceFor(offer, 'luxury', 'round-trip', 1) ?? 0, 10)).toBe(250)
    expect(getAnchorPriceUsd(priceFor(offer, 'hiace', 'round-trip', 1) ?? 0, 10)).toBe(300)
    expect(getAnchorPriceUsd(80, 0)).toBeNull()
    expect(getAnchorPriceUsd(80, 91)).toBeNull()
    expect(getAnchorPriceUsd(80, 20.5)).toBeNull()
    expect(getAnchorPriceUsd(80, null)).toBeNull()
    expect(getDiscountBadgeLabel(20, null, '{percent}% RABATT')).toBe('20% RABATT')
    expect(getDiscountBadgeLabel(20, 'Limited offer', '{percent}% OFF')).toBe('Limited offer')
    expect(getDiscountBadgeLabel(0)).toBeNull()
  })
})
