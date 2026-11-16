import { describe, it, expect, beforeEach, vi } from 'vitest'
import { formatPriceSync, formatPrice, DEFAULT_FALLBACK_RATES } from '../lib/currency'

describe('Currency Utility', () => {
  it('formats EGP directly with whole numbers', () => {
    const formatted = formatPriceSync(1200, 'EGP', DEFAULT_FALLBACK_RATES)
    expect(formatted).toBe('1,200 EGP')
  })

  it('converts EGP to USD using exchange rates', () => {
    // 5000 EGP with rate ~49.5 => ~$101
    const formatted = formatPriceSync(5000, 'USD', DEFAULT_FALLBACK_RATES)
    expect(formatted).toContain('$')
    expect(formatted).toMatch(/\$\d+/)
  })

  it('converts EGP to EUR using exchange rates', () => {
    const formatted = formatPriceSync(5000, 'EUR', DEFAULT_FALLBACK_RATES)
    expect(formatted).toContain('€')
  })

  it('converts EGP to GBP using exchange rates', () => {
    const formatted = formatPriceSync(5000, 'GBP', DEFAULT_FALLBACK_RATES)
    expect(formatted).toContain('£')
  })

  it('handles zero or negative price gracefully', () => {
    expect(formatPriceSync(0, 'EGP', DEFAULT_FALLBACK_RATES)).toBe('0 EGP')
    expect(formatPriceSync(0, 'USD', DEFAULT_FALLBACK_RATES)).toBe('$0')
  })

  it('has valid fallback exchange rates defined', () => {
    expect(DEFAULT_FALLBACK_RATES.USD).toBeGreaterThan(0)
    expect(DEFAULT_FALLBACK_RATES.EUR).toBeGreaterThan(0)
    expect(DEFAULT_FALLBACK_RATES.GBP).toBeGreaterThan(0)
  })

  it('formatPrice returns formatted price', () => {
    const result = formatPrice(1200, 'EGP')
    expect(result).toBe('1,200 EGP')
  })
})
