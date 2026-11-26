import { describe, it, expect } from 'vitest'
import { mapDbErrorToCode, getLocalizedBookingError } from '../lib/turnstileErrors'

describe('Turnstile & create_booking_secure pure error mapping', () => {
  it('correctly maps database exceptions to stable error codes', () => {
    expect(mapDbErrorToCode('Pickup time cannot be in the past')).toBe('past_time')
    expect(mapDbErrorToCode('Pickup time cannot be more than 12 months in the future')).toBe('time_too_far')
    expect(mapDbErrorToCode('Too many requests. Please try again later')).toBe('rate_limit')
    expect(mapDbErrorToCode('Vehicle capacity exceeded: sedan allows 3 passengers')).toBe('capacity_exceeded')
    expect(mapDbErrorToCode('This route is not available')).toBe('unavailable')
    expect(mapDbErrorToCode('This vehicle or trip type is not available on this route')).toBe('unavailable')
    expect(mapDbErrorToCode('Invalid number of passengers (1-15 allowed)')).toBe('invalid_passengers')
    expect(mapDbErrorToCode('Invalid number of bags (0-15 allowed)')).toBe('invalid_bags')
    expect(mapDbErrorToCode('Guest name must be between 2 and 100 characters')).toBe('invalid_name')
    expect(mapDbErrorToCode('Guest phone must be between 6 and 30 characters')).toBe('invalid_phone')
    expect(mapDbErrorToCode('Guest email must not exceed 254 characters')).toBe('invalid_email')
    expect(mapDbErrorToCode('Pickup location must be between 1 and 200 characters')).toBe('invalid_location')
    expect(mapDbErrorToCode('Dropoff location must be between 1 and 200 characters')).toBe('invalid_location')
    expect(mapDbErrorToCode('Invalid vehicle type')).toBe('invalid_trip')
    expect(mapDbErrorToCode('Invalid trip type')).toBe('invalid_trip')
    expect(mapDbErrorToCode('Database connection lost')).toBe('booking_failed')
    expect(mapDbErrorToCode('')).toBe('booking_failed')
  })

  it('provides translated user-friendly messages for all error codes in English and Arabic', () => {
    const errorCodes = [
      'bot_detected',
      'form_submitted_too_fast',
      'turnstile_missing',
      'turnstile_failed',
      'turnstile_verification_failed',
      'turnstile_load_failed',
      'past_time',
      'time_too_far',
      'rate_limit',
      'unavailable',
      'invalid_passengers',
      'invalid_bags',
      'invalid_name',
      'invalid_phone',
      'invalid_email',
      'invalid_location',
      'invalid_trip',
      'timeout',
      'booking_failed',
    ]

    for (const code of errorCodes) {
      const enMsg = getLocalizedBookingError(code, 'en')
      const arMsg = getLocalizedBookingError(code, 'ar')

      expect(enMsg).toBeTruthy()
      expect(typeof enMsg).toBe('string')
      expect(enMsg.length).toBeGreaterThan(5)

      expect(arMsg).toBeTruthy()
      expect(typeof arMsg).toBe('string')
      expect(arMsg.length).toBeGreaterThan(5)

      // Ensure English and Arabic are distinct localized messages
      expect(enMsg).not.toEqual(arMsg)
    }
  })

  it('handles unknown or unexpected codes with a friendly fallback', () => {
    const fallbackEn = getLocalizedBookingError('unexpected_random_code', 'en')
    const fallbackAr = getLocalizedBookingError('unexpected_random_code', 'ar')

    expect(fallbackEn).toContain('Could not complete your booking')
    expect(fallbackAr).toContain('تعذر إتمام الحجز')
  })
})
