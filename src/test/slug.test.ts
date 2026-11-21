import { describe, it, expect } from 'vitest'
import { makeSlug } from '../lib/slug'

describe('makeSlug utility function', () => {
  it('converts names with double arrows and whitespace to a clean slug', () => {
    expect(makeSlug('Hurghada ↔ Cairo')).toBe('hurghada-cairo')
    expect(makeSlug('Hurghada ↔️ Cairo')).toBe('hurghada-cairo')
  })

  it('converts standard English route titles to kebab-case', () => {
    expect(makeSlug('Luxor to Aswan')).toBe('luxor-to-aswan')
    expect(makeSlug('Luxor International Airport (LXR) ↔ City')).toBe('luxor-international-airport-lxr-city')
  })

  it('generates a fallback timestamped slug for Arabic-only titles', () => {
    const slug = makeSlug('رحلة الأقصر إلى أسوان')
    expect(slug).toMatch(/^route-\d+$/)
  })

  it('handles existing slug collisions by appending -2, -3, etc.', () => {
    const existing = ['hurghada-cairo', 'hurghada-cairo-2']
    expect(makeSlug('Hurghada ↔ Cairo', existing)).toBe('hurghada-cairo-3')
  })

  it('handles repeated symbols, underscores, and extra whitespace cleanly', () => {
    expect(makeSlug('  __Luxor---Aswan___Trip---  ')).toBe('luxor-aswan-trip')
    expect(makeSlug('')).toMatch(/^route-\d+$/)
  })
})
