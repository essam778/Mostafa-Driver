import { describe, it, expect } from 'vitest'
import { STATIC_TRIPS } from '../data/trips'
import { buildTripCard } from '../lib/destinations'

describe('Submarina Trips Routes & Excursions Data', () => {
  it('contains all static routes, airport transfers, and excursions', () => {
    expect(STATIC_TRIPS.length).toBeGreaterThanOrEqual(10)
  })

  it('all trips have required properties and positive USD prices', () => {
    STATIC_TRIPS.forEach((trip) => {
      expect(trip.id).toBeTruthy()
      expect(trip.title).toBeTruthy()
      expect(trip.pickup).toBeTruthy()
      expect(trip.dropoff).toBeTruthy()
      expect(trip.sedanPrice.oneWay).toBeGreaterThan(0)
      expect(trip.imageUrl).toMatch(/^https?:\/\//)
      expect(Array.isArray(trip.highlights)).toBe(true)
      expect(trip.highlights.length).toBeGreaterThan(0)
    })
  })

  it('includes specified intercity routes with exact rates', () => {
    const luxorAswan = STATIC_TRIPS.find((t) => t.id === 'luxor-aswan')
    expect(luxorAswan).toBeDefined()
    expect(luxorAswan?.sedanPrice.oneWay).toBe(53)
    expect(luxorAswan?.sedanPrice.roundTrip).toBe(85)
    expect(luxorAswan?.luxuryPrice?.oneWay).toBe(65)
    expect(luxorAswan?.hiacePrice?.oneWay).toBe(65)

    const luxorHurghada = STATIC_TRIPS.find((t) => t.id === 'luxor-hurghada')
    expect(luxorHurghada?.allowRoundTrip).toBe(false)
    expect(luxorHurghada?.sedanPrice.oneWay).toBe(53)

    const luxorMarsaAlam = STATIC_TRIPS.find((t) => t.id === 'luxor-marsa-alam')
    expect(luxorMarsaAlam?.sedanPrice.oneWay).toBe(100)
    expect(luxorMarsaAlam?.hiacePrice).toBeUndefined() // HiAce disabled for this route

    const aswanMarsaAlam = STATIC_TRIPS.find((t) => t.id === 'aswan-marsa-alam')
    expect(aswanMarsaAlam?.sedanPrice.oneWay).toBe(135)
    expect(aswanMarsaAlam?.hiacePrice).toBeUndefined() // HiAce disabled for this route

    const luxorCairo = STATIC_TRIPS.find((t) => t.id === 'luxor-cairo')
    expect(luxorCairo?.hiacePrice?.oneWay).toBe(177)
  })

  it('includes special over-day tours and hot air balloon experience', () => {
    const hurghadaLuxorDay = STATIC_TRIPS.find((t) => t.id === 'hurghada-luxor-day-trip')
    expect(hurghadaLuxorDay?.sedanPrice.oneWay).toBe(140)

    const balloon = STATIC_TRIPS.find((t) => t.id === 'luxor-hot-air-balloon')
    expect(balloon?.isPerPerson).toBe(true)
    expect(balloon?.perPersonRate).toBe(70)
  })

  it('maps display-only promotional prices from destination rows', () => {
    const trip = buildTripCard({
      id: 'destination-id',
      slug: 'promo-route',
      name: 'Promo route',
      description: null,
      image_url: null,
      est_price_egp: null,
      price_usd: 80,
      original_price_usd: 100,
      discount_percent: 20,
      discount_badge: 'Special offer',
    })

    expect(trip.fromPrice).toBe(80)
    expect(trip.originalPriceUsd).toBe(100)
    expect(trip.discountPercent).toBe(20)
    expect(trip.discountBadge).toBe('Special offer')
  })
})
