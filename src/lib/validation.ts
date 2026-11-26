/**
 * Pure input validation utilities for Submarina Trips.
 * Strict client-side counterparts to database constraints and security triggers.
 */

export const PROFANITY_LONG_WORDS: readonly string[] = [
  'fuck',
  'shit',
  'asshole',
  'bitch',
  'شرموط',
  'قحبة',
  'منيوك',
]

export const PROFANITY_SHORT_ARABIC: readonly string[] = [
  'عرص',
  'كس',
  'طيز',
]

export const PROFANITY_BLOCKLIST: readonly string[] = [
  ...PROFANITY_LONG_WORDS,
  ...PROFANITY_SHORT_ARABIC,
]

export const COMMON_TLDS =
  'com|net|org|info|biz|io|ly|xyz|shop|site|online|app|link|top|club|vip|ru|cn|eg|uk'

export const URL_REGEX_CI = /https?:\/\/|\bwww\.|\.(com|net|org)\b/i
export const URL_REGEX_LOWER = /[a-z0-9]\.(info|biz|io|ly|xyz|shop|site|online|app|link|top|club|vip|ru|cn|eg|uk)\b/

export const URL_REGEX = URL_REGEX_CI

export function isUrlOrDomain(text: string): boolean {
  return URL_REGEX_CI.test(text) || URL_REGEX_LOWER.test(text)
}

export const EMAIL_REGEX = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/i

export const DIGIT_RUN_REGEX = /([0-9\u0660-\u0669\u06F0-\u06F9][\s-]*){7,}/

export const REPEATED_CHARS_REGEX = /(.)\1{7,}/i

/**
 * Validates a person's name:
 * - 2 to 80 characters after trimming
 * - Supports Unicode letters (\p{L}), spaces, hyphens, and apostrophes
 */
export function isValidPersonName(name: string | null | undefined): boolean {
  if (!name) return false
  const trimmed = name.trim()
  if (trimmed.length < 2 || trimmed.length > 80) return false
  // Unicode letter classes, whitespace, hyphen, apostrophe
  return /^[\p{L}\s'-]+$/u.test(trimmed)
}

/**
 * Validates a phone number:
 * - Strips whitespace, dashes, parentheses, dots
 * - Allows optional leading +
 * - Requires 8 to 15 digits (ITU E.164 standard boundary)
 */
export function isValidPhone(phone: string | null | undefined): boolean {
  if (!phone) return false
  const cleaned = phone.replace(/[\s\-().]/g, '')
  return /^\+?[0-9]{8,15}$/.test(cleaned)
}

/**
 * Normalizes phone numbers for WhatsApp links (wa.me):
 * - Strips all non-digit characters
 * - Strips leading international exit code '00'
 * - Prepends country code '2' if it is an 11-digit Egyptian domestic mobile number starting with '01'
 */
export function normalizeWhatsAppPhone(phone: string | null | undefined): string {
  if (!phone) return ''
  let digits = phone.replace(/\D/g, '')
  if (digits.startsWith('00')) {
    digits = digits.slice(2)
  }
  if (digits.startsWith('01') && digits.length === 11) {
    digits = `2${digits}`
  }
  return digits
}

/**
 * Validates an email address:
 * - Length at most 254 characters (RFC 5321)
 * - Lightweight standard email format check
 */
export function isValidEmail(email: string | null | undefined): boolean {
  if (!email) return false
  const trimmed = email.trim()
  if (trimmed.length < 3 || trimmed.length > 254) return false
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)
}

export interface RiskSignal {
  level: 'warning' | 'danger'
  reason: string
}

/**
 * Detects suspicious or prank booking indicators to protect drivers:
 * 1. Test, prank, or placeholder names (e.g. "asdf", "test", "xxx", repeated characters)
 * 2. Repeated or sequential phone digits (e.g. 000000, 123456, 987654)
 * 3. High-frequency duplicate submissions from the same contact within 24 hours
 */
export function detectBookingRiskSignals(
  booking: {
    guest_name?: string | null
    guest_phone?: string | null
    guest_email?: string | null
    created_at?: string | null
    id?: string | null
  },
  allBookings?: Array<{
    id?: string | null
    guest_phone?: string | null
    guest_email?: string | null
    created_at?: string | null
  }>,
): RiskSignal[] {
  const signals: RiskSignal[] = []
  const name = (booking.guest_name || '').trim().toLowerCase()
  const phoneDigits = (booking.guest_phone || '').replace(/\D/g, '')
  const email = (booking.guest_email || '').trim().toLowerCase()

  // 1. Test or placeholder name heuristics
  const testNamePattern = /\b(test|tester|testing|fake|asdf|qwer|zxcv|xyz|xxx|admin|demo|null|undefined)\b/i
  const repeatedCharPattern = /(.)\1{3,}/i // e.g. "aaaa"
  if (testNamePattern.test(name) || repeatedCharPattern.test(name)) {
    signals.push({ level: 'warning', reason: 'Possible test or placeholder name' })
  }

  // 2. Sequential or repetitive phone digits
  const repeatedDigitsPattern = /(.)\1{4,}/ // 5+ identical digits in a row (e.g. 000000, 111111)
  const sequentialAscPattern = /012345|123456|234567|345678|456789|567890/
  const sequentialDescPattern = /987654|876543|765432|654321|543210/
  if (
    repeatedDigitsPattern.test(phoneDigits) ||
    sequentialAscPattern.test(phoneDigits) ||
    sequentialDescPattern.test(phoneDigits)
  ) {
    signals.push({ level: 'danger', reason: 'Sequential or repeated phone digits' })
  }

  // 3. Multi-booking surge from same phone or email within 24 hours
  if (allBookings && allBookings.length > 0 && booking.created_at) {
    const bookingTime = new Date(booking.created_at).getTime()
    const oneDayMs = 24 * 60 * 60 * 1000

    const recentDuplicates = allBookings.filter((b) => {
      if (b.id && booking.id && b.id === booking.id) return false
      if (!b.created_at) return false
      const otherTime = new Date(b.created_at).getTime()
      if (Math.abs(bookingTime - otherTime) > oneDayMs) return false

      const otherPhoneDigits = (b.guest_phone || '').replace(/\D/g, '')
      const samePhone = phoneDigits.length >= 8 && otherPhoneDigits === phoneDigits
      const sameEmail = email.length >= 5 && (b.guest_email || '').trim().toLowerCase() === email

      return samePhone || sameEmail
    })

    if (recentDuplicates.length >= 2) {
      signals.push({
        level: 'warning',
        reason: `${recentDuplicates.length + 1} bookings from contact in 24h`,
      })
    }
  }

  return signals
}

/**
 * Validates free text fields with min and max bounds after trimming.
 */
export function isValidFreeText(
  text: string | null | undefined,
  maxLength: number,
  minLength = 0,
): boolean {
  const trimmed = (text || '').trim()
  return trimmed.length >= minLength && trimmed.length <= maxLength
}

/**
 * Validates passenger count: integer between 1 and 15.
 */
export function isValidPassengers(count: unknown): boolean {
  const num = Number(count)
  return Number.isInteger(num) && num >= 1 && num <= 15
}

/**
 * Validates luggage bag count: integer between 0 and 15.
 */
export function isValidBags(count: unknown): boolean {
  const num = Number(count)
  return Number.isInteger(num) && num >= 0 && num <= 15
}

/**
 * Validates pickup date/time:
 * - Not in the past (with a 10-minute grace window for clock drift/form filling)
 * - Not more than 12 months (366 days) into the future
 */
export function isValidPickupDateTime(
  pickupAt: string | Date | null | undefined,
  nowMs = Date.now(),
): { valid: boolean; error?: 'past' | 'too_far' | 'invalid' } {
  if (!pickupAt) return { valid: false, error: 'invalid' }
  const date = typeof pickupAt === 'string' ? new Date(pickupAt) : pickupAt
  if (isNaN(date.getTime())) {
    return { valid: false, error: 'invalid' }
  }

  // Grace period: allow up to 10 minutes in the past
  if (date.getTime() < nowMs - 10 * 60 * 1000) {
    return { valid: false, error: 'past' }
  }

  // Max 12 months ahead (~366 days)
  const maxFuture = nowMs + 366 * 24 * 60 * 60 * 1000
  if (date.getTime() > maxFuture) {
    return { valid: false, error: 'too_far' }
  }

  return { valid: true }
}

export interface ReviewInput {
  name: string
  rating: number
  text: string
  country?: string
  route?: string
}

/**
 * Validates review submission fields according to DB constraints:
 * - name: 2..60 characters
 * - text: 5..800 characters
 * - rating: 1..5 integer
 * - country: <= 60 characters
 * - route: <= 120 characters
 */
export function validateReviewInput(input: ReviewInput): {
  valid: boolean
  errors: Record<string, string>
} {
  const errors: Record<string, string> = {}
  const nameTrimmed = (input.name || '').trim()
  const textTrimmed = (input.text || '').trim()
  const countryTrimmed = (input.country || '').trim()
  const routeTrimmed = (input.route || '').trim()

  if (nameTrimmed.length < 2 || nameTrimmed.length > 60) {
    errors.name = 'Guest name must be between 2 and 60 characters.'
  }

  if (textTrimmed.length < 5 || textTrimmed.length > 800) {
    errors.text = 'Review text must be between 5 and 800 characters.'
  }

  const ratingNum = Number(input.rating)
  if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
    errors.rating = 'Rating must be an integer between 1 and 5.'
  }

  if (countryTrimmed.length > 60) {
    errors.country = 'Guest country must not exceed 60 characters.'
  }

  if (routeTrimmed.length > 120) {
    errors.route = 'Trip route must not exceed 120 characters.'
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  }
}

/**
 * Mirrors the database auto-publish heuristic:
 * Checks whether a review will be auto-approved (true) or held for driver review (false).
 */
export function predictReviewAutoApproval(
  name: string,
  text: string,
): { willAutoApprove: boolean; reasons: string[] } {
  const reasons: string[] = []
  const combined = `${name || ''} ${text || ''}`.trim()
  const lowerCombined = combined.toLowerCase()

  // 1. Protocol, www patterns, or common TLD domain (rejects "visit example.com", accepts "Great trip.Thanks")
  if (isUrlOrDomain(combined)) {
    reasons.push('contains_url')
  }

  // 2. Email address
  if (EMAIL_REGEX.test(combined)) {
    reasons.push('contains_email')
  }

  // 3. 7+ digits sequence (including Arabic-Indic digits ٠-٩ and spaces/dashes)
  if (DIGIT_RUN_REGEX.test(combined)) {
    reasons.push('contains_phone_digits')
  }

  // 4. Repeated character 8+ times
  if (REPEATED_CHARS_REGEX.test(combined)) {
    reasons.push('repeated_characters')
  }

  // 5. Mostly uppercase when text > 20 chars
  const reviewText = (text || '').trim()
  if (reviewText.length > 20) {
    const upperCount = (reviewText.match(/[A-Z]/g) || []).length
    const letterCount = (reviewText.match(/[a-zA-Z]/g) || []).length
    if (letterCount > 10 && upperCount / letterCount > 0.65) {
      reasons.push('excessive_uppercase')
    }
  }

  // 6. Blocklist
  // Long words (4+ chars) matched as substring
  for (const word of PROFANITY_LONG_WORDS) {
    if (lowerCombined.includes(word.toLowerCase())) {
      reasons.push(`blocklisted_word_${word}`)
      break
    }
  }

  // Short Arabic words (<4 chars) matched as whole words with boundary class
  // (not a-z, 0-9, underscore or Arabic letters U+0600-U+06FF)
  if (!reasons.some((r) => r.startsWith('blocklisted_word_'))) {
    for (const word of PROFANITY_SHORT_ARABIC) {
      const wordPattern = new RegExp(
        `(^|[^a-zA-Z0-9_\\u0600-\\u06FF])${word}([^a-zA-Z0-9_\\u0600-\\u06FF]|$)`,
        'i',
      )
      if (wordPattern.test(combined)) {
        reasons.push(`blocklisted_word_${word}`)
        break
      }
    }
  }

  return {
    willAutoApprove: reasons.length === 0,
    reasons,
  }
}

export interface RouteEditorInput {
  name?: string | null
  description?: string | null
  duration?: string | null
  distance?: string | null
  badge?: string | null
  pickup_default?: string | null
  dropoff_default?: string | null
  image_url?: string | null
}

/**
 * Validates admin route editor inputs:
 * - name <= 80
 * - description <= 600
 * - duration <= 30
 * - distance <= 30
 * - badge <= 30
 * - pickup_default <= 80
 * - dropoff_default <= 80
 * - image_url must start with https:// if provided
 *
 * Existing stored data must never block the driver. Checks apply only to fields
 * whose value changed in this editing session (compared to loaded original).
 */
export function validateRouteEditorInput(
  input: RouteEditorInput,
  original?: RouteEditorInput | null,
): {
  valid: boolean
  error?: string
} {
  const isChanged = (current?: string | null, orig?: string | null): boolean => {
    if (!original) return true // new route creation or no original provided
    return (current ?? '') !== (orig ?? '')
  }

  const name = (input.name || '').trim()
  if (!name) return { valid: false, error: 'Route name is required.' }

  if (isChanged(input.name, original?.name) && name.length > 80) {
    return { valid: false, error: 'Route name must not exceed 80 characters.' }
  }

  if (
    isChanged(input.description, original?.description) &&
    input.description &&
    input.description.trim().length > 600
  ) {
    return { valid: false, error: 'Description must not exceed 600 characters.' }
  }

  if (
    isChanged(input.duration, original?.duration) &&
    input.duration &&
    input.duration.trim().length > 30
  ) {
    return { valid: false, error: 'Duration must not exceed 30 characters.' }
  }

  if (
    isChanged(input.distance, original?.distance) &&
    input.distance &&
    input.distance.trim().length > 30
  ) {
    return { valid: false, error: 'Distance must not exceed 30 characters.' }
  }

  if (
    isChanged(input.badge, original?.badge) &&
    input.badge &&
    input.badge.trim().length > 30
  ) {
    return { valid: false, error: 'Badge label must not exceed 30 characters.' }
  }

  if (
    isChanged(input.pickup_default, original?.pickup_default) &&
    input.pickup_default &&
    input.pickup_default.trim().length > 80
  ) {
    return { valid: false, error: 'Pickup location default must not exceed 80 characters.' }
  }

  if (
    isChanged(input.dropoff_default, original?.dropoff_default) &&
    input.dropoff_default &&
    input.dropoff_default.trim().length > 80
  ) {
    return { valid: false, error: 'Dropoff location default must not exceed 80 characters.' }
  }

  if (
    isChanged(input.image_url, original?.image_url) &&
    input.image_url &&
    input.image_url.trim()
  ) {
    const url = input.image_url.trim()
    if (!url.startsWith('https://')) {
      return { valid: false, error: 'Trip photo URL must start with https://' }
    }
  }

  return { valid: true }
}

export interface DestinationPromoFields {
  original_price_usd: number | null
  discount_percent: number | null
  discount_badge: string | null
}

type OptionalPromoNumber = number | string | null | undefined

export function normalizeDestinationPromoFields(input: {
  original_price_usd?: OptionalPromoNumber
  discount_percent?: OptionalPromoNumber
  discount_badge?: string | null
}):
  | { valid: true; value: DestinationPromoFields }
  | { valid: false; field: 'original_price_usd' | 'discount_percent' } {
  const normalizeNumber = (value: OptionalPromoNumber): number | null => {
    if (value == null || (typeof value === 'string' && !value.trim())) return null
    return Number(value)
  }

  const originalPriceUsd = normalizeNumber(input.original_price_usd)
  if (originalPriceUsd !== null && (!Number.isFinite(originalPriceUsd) || originalPriceUsd <= 0)) {
    return { valid: false, field: 'original_price_usd' }
  }

  const discountPercent = normalizeNumber(input.discount_percent)
  if (
    discountPercent !== null &&
    (!Number.isInteger(discountPercent) || discountPercent < 1 || discountPercent > 90)
  ) {
    return { valid: false, field: 'discount_percent' }
  }

  return {
    valid: true,
    value: {
      original_price_usd: originalPriceUsd,
      discount_percent: discountPercent,
      discount_badge: input.discount_badge?.trim() || null,
    },
  }
}
