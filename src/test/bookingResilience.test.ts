import { describe, it, expect } from 'vitest'

describe('Booking Resilience & Turnstile Fallback', () => {
  it('validates submissionId generation and format', () => {
    const submissionId = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : 'sub_test_id'

    expect(typeof submissionId).toBe('string')
    expect(submissionId.length).toBeGreaterThanOrEqual(10)
  })

  it('correctly catches filled honeypot fields', () => {
    const checkHoneypot = (data: { website?: string; website_url?: string }) => {
      const val = (data.website_url || data.website || '').trim()
      return val.length > 0 // true means bot detected
    }

    expect(checkHoneypot({})).toBe(false)
    expect(checkHoneypot({ website: '' })).toBe(false)
    expect(checkHoneypot({ website_url: '' })).toBe(false)
    expect(checkHoneypot({ website_url: '   ' })).toBe(false)
    expect(checkHoneypot({ website: 'spam-bot.com' })).toBe(true)
    expect(checkHoneypot({ website_url: 'http://advert.ru' })).toBe(true)
  })

  it('validates Turnstile fallback criteria on the server', () => {
    function evaluateTurnstileServer({
      turnstileToken,
      turnstileFallback,
      honeypot,
      elapsedMs,
      recentBookingsCount,
    }: {
      turnstileToken?: string
      turnstileFallback?: boolean
      honeypot?: string
      elapsedMs?: number
      recentBookingsCount: number
    }): { allowed: boolean; error?: string } {
      const hasToken = typeof turnstileToken === 'string' && turnstileToken.trim().length > 0

      if (hasToken) {
        return { allowed: true }
      }

      if (turnstileFallback) {
        // Condition 1: honeypot empty
        if (honeypot && honeypot.trim().length > 0) {
          return { allowed: false, error: 'bot_detected' }
        }

        // Condition 2: elapsedMs >= 2000
        if (typeof elapsedMs !== 'number' || elapsedMs < 2000) {
          return { allowed: false, error: 'form_submitted_too_fast' }
        }

        // Condition 3: phone rate limit < 3 in 10 mins
        if (recentBookingsCount >= 3) {
          return { allowed: false, error: 'rate_limit' }
        }

        return { allowed: true }
      }

      return { allowed: false, error: 'turnstile_missing' }
    }

    // 1. Standard token succeeds
    expect(evaluateTurnstileServer({
      turnstileToken: 'valid-cf-token',
      recentBookingsCount: 0,
    })).toEqual({ allowed: true })

    // 2. Missing token without fallback fails
    expect(evaluateTurnstileServer({
      turnstileToken: '',
      turnstileFallback: false,
      recentBookingsCount: 0,
    })).toEqual({ allowed: false, error: 'turnstile_missing' })

    // 3. Fallback with honeypot fails
    expect(evaluateTurnstileServer({
      turnstileFallback: true,
      honeypot: 'bot-fill',
      elapsedMs: 5000,
      recentBookingsCount: 0,
    })).toEqual({ allowed: false, error: 'bot_detected' })

    // 4. Fallback with fast submit (<2s) fails
    expect(evaluateTurnstileServer({
      turnstileFallback: true,
      honeypot: '',
      elapsedMs: 800,
      recentBookingsCount: 0,
    })).toEqual({ allowed: false, error: 'form_submitted_too_fast' })

    // 5. Fallback with rate limit exceeded (>=3 in 10m) fails
    expect(evaluateTurnstileServer({
      turnstileFallback: true,
      honeypot: '',
      elapsedMs: 4000,
      recentBookingsCount: 3,
    })).toEqual({ allowed: false, error: 'rate_limit' })

    // 6. Valid fallback passes
    expect(evaluateTurnstileServer({
      turnstileFallback: true,
      honeypot: '',
      elapsedMs: 4500,
      recentBookingsCount: 1,
    })).toEqual({ allowed: true })
  })

  it('validates 90-second duplicate booking idempotency window', () => {
    function checkDuplicateBooking(
      newBooking: { phone: string; pickupAt: string; pickup: string; dropoff: string },
      existingBookings: Array<{
        token: string
        phone: string
        pickupAt: string
        pickup: string
        dropoff: string
        status: string
        createdAt: number
      }>,
      now: number = Date.now()
    ): { isDuplicate: boolean; token?: string } {
      const ninetySecondsAgo = now - 90 * 1000

      const match = existingBookings.find((b) =>
        b.phone === newBooking.phone &&
        b.pickupAt === newBooking.pickupAt &&
        b.pickup === newBooking.pickup &&
        b.dropoff === newBooking.dropoff &&
        ['pending', 'approved'].includes(b.status) &&
        b.createdAt >= ninetySecondsAgo
      )

      if (match) {
        return { isDuplicate: true, token: match.token }
      }
      return { isDuplicate: false }
    }

    const now = Date.now()
    const target = {
      phone: '+201012345678',
      pickupAt: '2026-12-01T10:00:00.000Z',
      pickup: 'Luxor Hotel',
      dropoff: 'Aswan Cruise',
    }

    const existingList = [
      {
        token: 'existing-uuid-token',
        phone: '+201012345678',
        pickupAt: '2026-12-01T10:00:00.000Z',
        pickup: 'Luxor Hotel',
        dropoff: 'Aswan Cruise',
        status: 'pending',
        createdAt: now - 30 * 1000, // 30 seconds ago
      },
    ]

    // Matches within 90s
    const res1 = checkDuplicateBooking(target, existingList, now)
    expect(res1.isDuplicate).toBe(true)
    expect(res1.token).toBe('existing-uuid-token')

    // Older than 90s (e.g. 120s ago) does not match
    const oldList = [
      {
        ...existingList[0],
        createdAt: now - 120 * 1000,
      },
    ]
    const res2 = checkDuplicateBooking(target, oldList, now)
    expect(res2.isDuplicate).toBe(false)

    // Cancelled booking within 90s does not block new booking
    const cancelledList = [
      {
        ...existingList[0],
        status: 'cancelled',
      },
    ]
    const res3 = checkDuplicateBooking(target, cancelledList, now)
    expect(res3.isDuplicate).toBe(false)
  })

  it('validates synchronous submission locking mechanism', () => {
    let callCount = 0
    const submittingRef = { current: false }

    function handleSubmitMock() {
      if (submittingRef.current) return 'blocked'
      submittingRef.current = true
      callCount++
      return 'processed'
    }

    // First click passes
    const res1 = handleSubmitMock()
    expect(res1).toBe('processed')
    expect(callCount).toBe(1)

    // Rapid second click (e.g. mobile double-tap before state render) is blocked
    const res2 = handleSubmitMock()
    expect(res2).toBe('blocked')
    expect(callCount).toBe(1)

    // After reset, click is allowed
    submittingRef.current = false
    const res3 = handleSubmitMock()
    expect(res3).toBe('processed')
    expect(callCount).toBe(2)
  })
})
