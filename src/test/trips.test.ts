import { describe, it, expect } from 'vitest'
import { POPULAR_TRIPS } from '../data/trips'

describe('Popular Trips Data', () => {
  it('contains verified popular destinations', () => {
    expect(POPULAR_TRIPS.length).toBeGreaterThanOrEqual(5)
  })

  it('all trips have required properties and positive prices', () => {
    POPULAR_TRIPS.forEach((trip) => {
      expect(trip.id).toBeTruthy()
      expect(trip.title).toBeTruthy()
      expect(trip.pickup).toBeTruthy()
      expect(trip.dropoff).toBeTruthy()
      expect(trip.est_price_egp).toBeGreaterThan(0)
      expect(trip.imageUrl).toMatch(/^https?:\/\//)
      expect(Array.isArray(trip.highlights)).toBe(true)
      expect(trip.highlights.length).toBeGreaterThan(0)
    })
  })

  it('includes key historical routes in Luxor', () => {
    const slugs = POPULAR_TRIPS.map((t) => t.slug)
    expect(slugs).toContain('valley-of-the-kings')
    expect(slugs).toContain('aswan-edfu-kom-ombo')
    expect(slugs).toContain('hurghada')
  })
})
