import { describe, it, expect } from 'vitest'
import { formatPriceSync, formatPrice, DEFAULT_FALLBACK_RATES } from '../lib/currency'

describe('USD Currency Utility (Single Currency)', () => {
  it('formats USD prices cleanly with dollar symbol', () => {
    const formatted = formatPriceSync(53, 'USD', DEFAULT_FALLBACK_RATES)
    expect(formatted).toBe('$53')
  })

  it('formats larger amounts with thousand separators', () => {
    const formatted = formatPriceSync(1250, 'USD', DEFAULT_FALLBACK_RATES)
    expect(formatted).toBe('$1,250')
  })

  it('handles zero or null price gracefully', () => {
    expect(formatPriceSync(0, 'USD', DEFAULT_FALLBACK_RATES)).toBe('$0')
    expect(formatPrice(0)).toBe('$0')
  })

  it('formatPrice defaults to USD', () => {
    const result = formatPrice(140)
    expect(result).toBe('$140')
  })
})
