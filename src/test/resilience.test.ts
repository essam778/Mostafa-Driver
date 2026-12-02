import { describe, it, expect, vi } from 'vitest'
import { importWithRetry, isChunkLoadError } from '../lib/lazyRetry'
import { isIgnoredClientError } from '../lib/analytics'

describe('Chunk Load Resilience & Error Filtering', () => {
  it('retries transient dynamic import failures and resolves on success', async () => {
    let attempts = 0
    const mod = await importWithRetry(async () => {
      attempts += 1
      if (attempts < 2) {
        throw new TypeError('Failed to fetch dynamically imported module: https://www.submarinatrips.com/assets/geo.js')
      }
      return { ok: true }
    }, 2, 10)

    expect(mod).toEqual({ ok: true })
    expect(attempts).toBe(2)
  })

  it('identifies dynamic module / chunk load errors', () => {
    expect(isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: /assets/x.js'))).toBe(true)
    expect(isChunkLoadError(new Error('Importing a module script failed.'))).toBe(true)
    expect(isChunkLoadError(new Error('Regular runtime bug'))).toBe(false)
  })

  it('filters out third-party extension and Script error noise', () => {
    expect(isIgnoredClientError('Script error.', null)).toBe(true)
    expect(
      isIgnoredClientError(new TypeError("undefined is not an object (evaluating 'window.ethereum.selectedAddress = undefined')"))
    ).toBe(true)
    expect(isIgnoredClientError(new Error('ResizeObserver loop completed with undelivered notifications.'))).toBe(true)
    expect(isIgnoredClientError(new Error('Booking submission failed'), 'at BookingForm.tsx:10')).toBe(false)
    vi.restoreAllMocks()
  })
})
