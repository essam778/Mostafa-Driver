import { describe, it, expect } from 'vitest'
import {
  isValidPersonName,
  isValidPhone,
  normalizeWhatsAppPhone,
  detectBookingRiskSignals,
  isValidEmail,
  isValidFreeText,
  isValidPassengers,
  isValidBags,
  isValidPickupDateTime,
  validateReviewInput,
  predictReviewAutoApproval,
  validateRouteEditorInput,
  normalizeDestinationPromoFields,
  type RouteEditorInput,
} from '../lib/validation'
import { STATIC_TRIPS } from '../data/trips'

describe('Input Validation Utilities', () => {
  // ─── 1. Person Name Validation ─────────────────────────────────────────────
  describe('isValidPersonName', () => {
    it('accepts valid English and Latin names', () => {
      expect(isValidPersonName('John Doe')).toBe(true)
      expect(isValidPersonName("Jean-Luc O'Connor")).toBe(true)
      expect(isValidPersonName('María José')).toBe(true)
    })

    it('accepts valid Arabic names', () => {
      expect(isValidPersonName('محمد أحمد')).toBe(true)
      expect(isValidPersonName('مصطفى محمود حسن')).toBe(true)
    })

    it('rejects names shorter than 2 characters or longer than 80 characters', () => {
      expect(isValidPersonName('J')).toBe(false)
      expect(isValidPersonName('')).toBe(false)
      expect(isValidPersonName('   ')).toBe(false)
      expect(isValidPersonName('A'.repeat(81))).toBe(false)
    })

    it('rejects names containing numbers or forbidden symbols', () => {
      expect(isValidPersonName('John123')).toBe(false)
      expect(isValidPersonName('Alex <script>')).toBe(false)
      expect(isValidPersonName('Jane@Doe')).toBe(false)
    })
  })

  // ─── 2. Phone Number Validation ────────────────────────────────────────────
  describe('isValidPhone', () => {
    it('accepts valid Egyptian international numbers with +20', () => {
      expect(isValidPhone('+201010846281')).toBe(true)
      expect(isValidPhone('+20 101 084 6281')).toBe(true)
      expect(isValidPhone('+20-101-084-6281')).toBe(true)
    })

    it('accepts valid Egyptian local and international mobile numbers', () => {
      expect(isValidPhone('01010846281')).toBe(true)
      expect(isValidPhone('+1 555 123 4567')).toBe(true)
      expect(isValidPhone('+44 (0) 7911 123456')).toBe(true)
      expect(isValidPhone('201010846281')).toBe(true)
    })

    it('rejects phone numbers with fewer than 8 or more than 15 digits', () => {
      expect(isValidPhone('1234567')).toBe(false) // 7 digits
      expect(isValidPhone('1234567890123456')).toBe(false) // 16 digits
      expect(isValidPhone('')).toBe(false)
    })

    it('rejects phone numbers containing letters or invalid characters', () => {
      expect(isValidPhone('+2010ABC46281')).toBe(false)
      expect(isValidPhone('phone: 01010846281')).toBe(false)
    })
  })

  // ─── 2b. WhatsApp Phone Normalization ───────────────────────────────────────
  describe('normalizeWhatsAppPhone', () => {
    it('prepends 2 to 11-digit domestic Egyptian mobile numbers starting with 01', () => {
      expect(normalizeWhatsAppPhone('01010846281')).toBe('201010846281')
      expect(normalizeWhatsAppPhone('01123456789')).toBe('201123456789')
      expect(normalizeWhatsAppPhone('01234567890')).toBe('201234567890')
      expect(normalizeWhatsAppPhone('01512345678')).toBe('201512345678')
      expect(normalizeWhatsAppPhone('010 1084 6281')).toBe('201010846281')
    })

    it('strips leading 00 from international numbers', () => {
      expect(normalizeWhatsAppPhone('00201010846281')).toBe('201010846281')
      expect(normalizeWhatsAppPhone('00447911123456')).toBe('447911123456')
      expect(normalizeWhatsAppPhone('0015551234567')).toBe('15551234567')
    })

    it('retains digits from international numbers with + or formatting', () => {
      expect(normalizeWhatsAppPhone('+201010846281')).toBe('201010846281')
      expect(normalizeWhatsAppPhone('+1 (555) 123-4567')).toBe('15551234567')
      expect(normalizeWhatsAppPhone('+44 7911 123456')).toBe('447911123456')
    })

    it('handles null, undefined or empty input gracefully', () => {
      expect(normalizeWhatsAppPhone(null)).toBe('')
      expect(normalizeWhatsAppPhone(undefined)).toBe('')
      expect(normalizeWhatsAppPhone('')).toBe('')
    })
  })

  // ─── 3. Email Validation ───────────────────────────────────────────────────
  describe('isValidEmail', () => {
    it('accepts valid email addresses', () => {
      expect(isValidEmail('submarinatrips@gmail.com')).toBe(true)
      expect(isValidEmail('traveler.name@example.co.uk')).toBe(true)
      expect(isValidEmail('user+tag@domain.travel')).toBe(true)
    })

    it('rejects malformed or empty email addresses', () => {
      expect(isValidEmail('')).toBe(false)
      expect(isValidEmail('plainaddress')).toBe(false)
      expect(isValidEmail('missing@domain')).toBe(false)
      expect(isValidEmail('@nodomain.com')).toBe(false)
      expect(isValidEmail('spaces in@email.com')).toBe(false)
    })

    it('rejects emails exceeding 254 characters', () => {
      const longDomain = 'a'.repeat(245) + '@domain.com'
      expect(isValidEmail(longDomain)).toBe(false)
    })
  })

  // ─── 4. Free Text Validation ───────────────────────────────────────────────
  describe('isValidFreeText', () => {
    it('validates text within bounds', () => {
      expect(isValidFreeText('Pick us up at Terminal 1', 100, 5)).toBe(true)
      expect(isValidFreeText('Short', 10, 1)).toBe(true)
    })

    it('rejects text exceeding maximum length or below minimum length', () => {
      expect(isValidFreeText('Hi', 100, 5)).toBe(false)
      expect(isValidFreeText('A'.repeat(50), 30)).toBe(false)
    })
  })

  // ─── 5. Passengers & Luggage Bags ───────────────────────────────────────────
  describe('isValidPassengers & isValidBags', () => {
    it('validates passengers in range 1..15', () => {
      expect(isValidPassengers(1)).toBe(true)
      expect(isValidPassengers(15)).toBe(true)
      expect(isValidPassengers('3')).toBe(true)
      expect(isValidPassengers(0)).toBe(false)
      expect(isValidPassengers(16)).toBe(false)
      expect(isValidPassengers(-1)).toBe(false)
      expect(isValidPassengers(2.5)).toBe(false)
    })

    it('validates luggage bags in range 0..15', () => {
      expect(isValidBags(0)).toBe(true)
      expect(isValidBags(5)).toBe(true)
      expect(isValidBags(15)).toBe(true)
      expect(isValidBags('2')).toBe(true)
      expect(isValidBags(-1)).toBe(false)
      expect(isValidBags(16)).toBe(false)
      expect(isValidBags(1.5)).toBe(false)
    })
  })

  // ─── 6. Pickup Date and Time ───────────────────────────────────────────────
  describe('isValidPickupDateTime', () => {
    const now = new Date('2026-11-22T12:00:00Z').getTime()

    it('accepts future dates within 12 months', () => {
      const future = new Date('2026-11-25T14:00:00Z')
      expect(isValidPickupDateTime(future, now)).toEqual({ valid: true })
    })

    it('allows a 10-minute grace window for clock drift', () => {
      const fiveMinsAgo = new Date(now - 5 * 60 * 1000)
      expect(isValidPickupDateTime(fiveMinsAgo, now)).toEqual({ valid: true })
    })

    it('rejects past dates older than 10 minutes', () => {
      const yesterday = new Date(now - 24 * 60 * 60 * 1000)
      expect(isValidPickupDateTime(yesterday, now)).toEqual({ valid: false, error: 'past' })
    })

    it('rejects dates more than 12 months ahead', () => {
      const farFuture = new Date(now + 400 * 24 * 60 * 60 * 1000)
      expect(isValidPickupDateTime(farFuture, now)).toEqual({ valid: false, error: 'too_far' })
    })

    it('rejects invalid date strings', () => {
      expect(isValidPickupDateTime('invalid-date', now)).toEqual({ valid: false, error: 'invalid' })
    })
  })

  // ─── 7. Reviews Validation ─────────────────────────────────────────────────
  describe('validateReviewInput', () => {
    it('accepts valid review submissions', () => {
      const res = validateReviewInput({
        name: 'Sarah Connor',
        rating: 5,
        text: 'Captain Mostafa was punctual, extremely courteous, and the car was ice cold!',
        country: 'United Kingdom',
        route: 'Luxor to Aswan',
      })
      expect(res.valid).toBe(true)
      expect(res.errors).toEqual({})
    })

    it('flags name too short or text too short', () => {
      const res = validateReviewInput({
        name: 'S',
        rating: 5,
        text: 'Good',
      })
      expect(res.valid).toBe(false)
      expect(res.errors.name).toBeDefined()
      expect(res.errors.text).toBeDefined()
    })

    it('flags rating outside 1..5', () => {
      const res = validateReviewInput({
        name: 'John Doe',
        rating: 6,
        text: 'Great ride through Valley of the Kings',
      })
      expect(res.valid).toBe(false)
      expect(res.errors.rating).toBeDefined()
    })

    it('flags text exceeding 800 characters', () => {
      const res = validateReviewInput({
        name: 'John Doe',
        rating: 5,
        text: 'A'.repeat(801),
      })
      expect(res.valid).toBe(false)
      expect(res.errors.text).toBeDefined()
    })
  })

  // ─── 8. Review Auto-Publish Prediction & Spam Checks ───────────────────────
  describe('predictReviewAutoApproval', () => {
    it('auto-approves clean, authentic reviews', () => {
      const res = predictReviewAutoApproval(
        'Emily Watson',
        'Wonderful service from Luxor airport to our Nile cruise. Very clean vehicle!',
      )
      expect(res.willAutoApprove).toBe(true)
      expect(res.reasons).toEqual([])
    })

    it('accepts reviews with dot-period sentences like "Great trip.Thanks"', () => {
      const res = predictReviewAutoApproval('John Smith', 'Great trip.Thanks to Captain Mostafa!')
      expect(res.willAutoApprove).toBe(true)
      expect(res.reasons).not.toContain('contains_url')
    })

    it('holds reviews with common domain extensions like "visit example.com"', () => {
      const res = predictReviewAutoApproval('Bot', 'Please visit example.com for tours')
      expect(res.willAutoApprove).toBe(false)
      expect(res.reasons).toContain('contains_url')
    })

    it('accepts reviews containing accusations like "this was a scam"', () => {
      const res = predictReviewAutoApproval('Unhappy Tourist', 'This was a scam and complete fraud')
      expect(res.willAutoApprove).toBe(true)
      expect(res.reasons).toEqual([])
    })

    it('accepts Arabic reviews containing innocent words that contain short substrings like كسب, كسر, كسل', () => {
      const res1 = predictReviewAutoApproval('سياحة', 'رحلة جميلة ونرجو كسب ثقة الجميع')
      expect(res1.willAutoApprove).toBe(true)
      expect(res1.reasons).toEqual([])

      const res2 = predictReviewAutoApproval('أحمد', 'السائق محترم جدا ولا يوجد أي كسل')
      expect(res2.willAutoApprove).toBe(true)
      expect(res2.reasons).toEqual([])
    })

    it('holds reviews containing real Arabic profanity (whole-word or long)', () => {
      const res1 = predictReviewAutoApproval('مجهول', 'سواق عرص ومش محترم')
      expect(res1.willAutoApprove).toBe(false)
      expect(res1.reasons).toContain('blocklisted_word_عرص')

      const res2 = predictReviewAutoApproval('مجهول', 'سواق شرموط')
      expect(res2.willAutoApprove).toBe(false)
      expect(res2.reasons).toContain('blocklisted_word_شرموط')
    })

    it('holds reviews containing English profanity from the blocklist', () => {
      const res = predictReviewAutoApproval('Angry Guest', 'The driver was a complete asshole')
      expect(res.willAutoApprove).toBe(false)
      expect(res.reasons).toContain('blocklisted_word_asshole')
    })

    it('flags reviews containing protocols or www patterns', () => {
      const res1 = predictReviewAutoApproval('Bot', 'Visit https://spam-site.com for discounts')
      expect(res1.willAutoApprove).toBe(false)
      expect(res1.reasons).toContain('contains_url')

      const res2 = predictReviewAutoApproval('Bot', 'Check out www.traveldeals.net today')
      expect(res2.willAutoApprove).toBe(false)
      expect(res2.reasons).toContain('contains_url')
    })

    it('flags reviews containing email addresses', () => {
      const res = predictReviewAutoApproval('Spammer', 'Contact me at booking@scamagency.com')
      expect(res.willAutoApprove).toBe(false)
      expect(res.reasons).toContain('contains_email')
    })

    it('flags reviews containing sequences of 7+ digits (phone numbers)', () => {
      const res = predictReviewAutoApproval('Driver Promo', 'Call driver directly on 0101 234 5678')
      expect(res.willAutoApprove).toBe(false)
      expect(res.reasons).toContain('contains_phone_digits')
    })

    it('flags reviews with 8+ repeated characters', () => {
      const res = predictReviewAutoApproval('John', 'Best ride everrrrrrrrrrr!')
      expect(res.willAutoApprove).toBe(false)
      expect(res.reasons).toContain('repeated_characters')
    })

    it('flags reviews that are mostly UPPERCASE when text > 20 characters', () => {
      const res = predictReviewAutoApproval('SHOUTER', 'THIS WAS THE BEST DRIVER SERVICE IN ALL OF EGYPT')
      expect(res.willAutoApprove).toBe(false)
      expect(res.reasons).toContain('excessive_uppercase')
    })

    describe('Ten required review test cases (published vs held)', () => {
      const cases: Array<{
        name: string
        text: string
        expectedPublished: boolean
        description: string
      }> = [
        {
          name: 'Sarah Connor',
          text: 'Great trip.Thanks everyone, wonderful driver',
          expectedPublished: true,
          description: '1. "Great trip.Thanks everyone, wonderful driver" -> published (true)',
        },
        {
          name: 'John Miller',
          text: 'Good trip.It was amazing and smooth',
          expectedPublished: true,
          description: '2. "Good trip.It was amazing and smooth" -> published (true)',
        },
        {
          name: 'David Wilson',
          text: 'Great driver.Top service all the way',
          expectedPublished: true,
          description: '3. "Great driver.Top service all the way" -> published (true)',
        },
        {
          name: 'محمد',
          text: 'رحلة جميلة وكسب كبير للوقت والمال',
          expectedPublished: true,
          description: '4. "رحلة جميلة وكسب كبير للوقت والمال" -> published (true)',
        },
        {
          name: 'Guest',
          text: 'Honestly this was a scam compared to the price list',
          expectedPublished: true,
          description: '5. "Honestly this was a scam compared to the price list" -> published (true)',
        },
        {
          name: 'Spammer',
          text: 'Book cheaper at example.com now',
          expectedPublished: false,
          description: '6. "Book cheaper at example.com now" -> held (false)',
        },
        {
          name: 'Promo Bot',
          text: 'Visit EXAMPLE.COM for deals',
          expectedPublished: false,
          description: '7. "Visit EXAMPLE.COM for deals" -> held (false)',
        },
        {
          name: 'Ad Driver',
          text: 'Call me 0100 123 4567 for a discount',
          expectedPublished: false,
          description: '8. "Call me 0100 123 4567 for a discount" -> held (false)',
        },
        {
          name: 'مجهول',
          text: 'سائق ابن كس والله',
          expectedPublished: false,
          description: '9. "سائق ابن كس والله" -> held (false)',
        },
        {
          name: 'Angry User',
          text: 'bullshit service honestly',
          expectedPublished: false,
          description: '10. "bullshit service honestly" -> held (false)',
        },
      ]

      for (const tc of cases) {
        it(tc.description, () => {
          const res = predictReviewAutoApproval(tc.name, tc.text)
          expect(res.willAutoApprove).toBe(tc.expectedPublished)
        })
      }
    })
  })

  // ─── 9. Admin Route Editor Validation ──────────────────────────────────────
  describe('validateRouteEditorInput', () => {
    it('accepts valid route editor inputs', () => {
      const res = validateRouteEditorInput({
        name: 'Luxor to Aswan Scenic Route',
        description: 'Private hotel-to-hotel chauffeur transfer via Kom Ombo & Edfu.',
        duration: '4 - 5 hrs',
        distance: '235 km',
        badge: 'Popular Route',
        pickup_default: 'Luxor Hotel',
        dropoff_default: 'Aswan Hotel',
        image_url: 'https://images.unsplash.com/photo-1539650116574-8efeb43e2750',
      })
      expect(res.valid).toBe(true)
      expect(res.error).toBeUndefined()
    })

    it('does not block driver on pre-existing legacy stored values if unchanged', () => {
      const legacyRoute = {
        name: 'Old Luxor Tour',
        description: 'D'.repeat(850), // over 600 characters from legacy static data
        duration: 'Around 4 to 5 hours driving time', // over 30 chars
        distance: '235 kilometers approximately', // over 30 chars
        badge: 'Special Exclusive VIP Tour Package', // over 30 chars
        pickup_default: 'Luxor hotel or cruise terminal lobby or station', // legacy
        dropoff_default: 'Aswan hotel or cruise terminal lobby or station', // legacy
        image_url: '/images/hero-1.webp', // relative path from static trips
      }

      // When saving unchanged, validation passes
      const res = validateRouteEditorInput(legacyRoute, legacyRoute)
      expect(res.valid).toBe(true)
      expect(res.error).toBeUndefined()
    })

    it('flags specific changed field when driver updates a value beyond limit', () => {
      const original = {
        name: 'Old Route',
        description: 'Short desc',
        image_url: 'https://example.com/photo.jpg',
      }

      // Driver changed image_url to an insecure URL
      const resImage = validateRouteEditorInput(
        { ...original, image_url: 'http://insecure.com/pic.jpg' },
        original,
      )
      expect(resImage.valid).toBe(false)
      expect(resImage.error).toBe('Trip photo URL must start with https://')

      // Driver changed description to > 600 chars
      const resDesc = validateRouteEditorInput(
        { ...original, description: 'X'.repeat(601) },
        original,
      )
      expect(resDesc.valid).toBe(false)
      expect(resDesc.error).toBe('Description must not exceed 600 characters.')

      // Driver changed name to > 80 chars
      const resName = validateRouteEditorInput(
        { ...original, name: 'N'.repeat(81) },
        original,
      )
      expect(resName.valid).toBe(false)
      expect(resName.error).toBe('Route name must not exceed 80 characters.')
    })

    it('rejects image URLs that do not start with https:// for new routes', () => {
      const res = validateRouteEditorInput({
        name: 'Cairo to Luxor',
        image_url: 'http://insecure-image.com/photo.jpg',
      })
      expect(res.valid).toBe(false)
      expect(res.error).toContain('https://')
    })

    describe('Six existing routes exceeding limits can still be saved when only price changes', () => {
      const targetSlugs = [
        'luxor-hot-air-balloon',
        'luxor-aswan',
        'luxor-cairo',
        'hurghada-luxor-day-trip',
        'luxor-over-day-tour',
        'luxor-aswan-temple-route',
      ]

      it('confirms the 6 routes exist and can be saved when price is updated (values unchanged)', () => {
        for (const slug of targetSlugs) {
          const staticTrip = STATIC_TRIPS.find((t) => t.id === slug)
          expect(staticTrip).toBeDefined()
          if (!staticTrip) continue

          const original: RouteEditorInput = {
            name: staticTrip.title,
            description: staticTrip.description,
            pickup_default: staticTrip.pickup,
            dropoff_default: staticTrip.dropoff,
            duration: staticTrip.duration,
            distance: staticTrip.distance || '',
            badge: staticTrip.badge || (staticTrip.category === 'excursion' ? 'VIP Excursion' : 'Popular Route'),
            image_url: staticTrip.imageUrl,
          }

          // Case A: Driver saves unchanged route (e.g. only price changed in state)
          const resUnchanged = validateRouteEditorInput(original, original)
          expect(resUnchanged.valid).toBe(true)
          expect(resUnchanged.error).toBeUndefined()

          // Case B: Driver edits a field (e.g. duration) beyond limits, should fail and name exact field
          const resChangedDuration = validateRouteEditorInput(
            { ...original, duration: 'A very long custom duration string over 30 chars' },
            original,
          )
          expect(resChangedDuration.valid).toBe(false)
          expect(resChangedDuration.error).toBe('Duration must not exceed 30 characters.')
        }
      })
    })
  })

  // ─── 8. Booking Risk Signals Detection ─────────────────────────────────────
  describe('detectBookingRiskSignals', () => {
    it('detects test or placeholder names', () => {
      expect(detectBookingRiskSignals({ guest_name: 'Test Booking', guest_phone: '+201010846281' })).toEqual(
        expect.arrayContaining([expect.objectContaining({ reason: expect.stringMatching(/test or placeholder/i) })])
      )
      expect(detectBookingRiskSignals({ guest_name: 'asdf asdf', guest_phone: '+201010846281' })).toEqual(
        expect.arrayContaining([expect.objectContaining({ reason: expect.stringMatching(/test or placeholder/i) })])
      )
      expect(detectBookingRiskSignals({ guest_name: 'Jooohn Daaaave', guest_phone: '+201010846281' })).toEqual(
        expect.arrayContaining([expect.objectContaining({ reason: expect.stringMatching(/test or placeholder/i) })])
      )
    })

    it('detects repeated or sequential phone digits', () => {
      expect(detectBookingRiskSignals({ guest_name: 'David Smith', guest_phone: '00000000000' })).toEqual(
        expect.arrayContaining([expect.objectContaining({ level: 'danger', reason: expect.stringMatching(/Sequential or repeated/i) })])
      )
      expect(detectBookingRiskSignals({ guest_name: 'David Smith', guest_phone: '0123456789' })).toEqual(
        expect.arrayContaining([expect.objectContaining({ level: 'danger', reason: expect.stringMatching(/Sequential or repeated/i) })])
      )
      expect(detectBookingRiskSignals({ guest_name: 'David Smith', guest_phone: '+44 987654321' })).toEqual(
        expect.arrayContaining([expect.objectContaining({ level: 'danger', reason: expect.stringMatching(/Sequential or repeated/i) })])
      )
    })

    it('detects multiple duplicate submissions from the same contact in 24 hours', () => {
      const now = new Date().toISOString()
      const existing = [
        { id: '1', guest_phone: '+201010846281', guest_email: 'sarah@example.com', created_at: now },
        { id: '2', guest_phone: '+201010846281', guest_email: 'sarah@example.com', created_at: now },
      ]
      const current = { id: '3', guest_name: 'Sarah Smith', guest_phone: '+201010846281', guest_email: 'sarah@example.com', created_at: now }

      const signals = detectBookingRiskSignals(current, existing)
      expect(signals).toEqual(
        expect.arrayContaining([expect.objectContaining({ reason: expect.stringMatching(/bookings from contact in 24h/i) })])
      )
    })

    it('returns empty array for clean legitimate bookings', () => {
      const cleanBooking = {
        id: '1',
        guest_name: 'Michael Schumacher',
        guest_phone: '+49 171 8934251',
        guest_email: 'michael.s@example.de',
        created_at: new Date().toISOString(),
      }
      expect(detectBookingRiskSignals(cleanBooking, [])).toEqual([])
    })
  })

  describe('normalizeDestinationPromoFields', () => {
    it('normalizes blank optional fields to null', () => {
      expect(normalizeDestinationPromoFields({
        original_price_usd: '  ',
        discount_percent: '',
        discount_badge: '  ',
      })).toEqual({
        valid: true,
        value: {
          original_price_usd: null,
          discount_percent: null,
          discount_badge: null,
        },
      })
    })

    it('accepts positive prices, whole discounts in range, and trims badge text', () => {
      expect(normalizeDestinationPromoFields({
        original_price_usd: '125.50',
        discount_percent: 90,
        discount_badge: '  Hot Deal  ',
      })).toEqual({
        valid: true,
        value: {
          original_price_usd: 125.5,
          discount_percent: 90,
          discount_badge: 'Hot Deal',
        },
      })
    })

    it('rejects non-positive prices and percentages outside the integer range 1..90', () => {
      expect(normalizeDestinationPromoFields({ original_price_usd: 0 }).valid).toBe(false)
      expect(normalizeDestinationPromoFields({ original_price_usd: Number.NaN }).valid).toBe(false)
      expect(normalizeDestinationPromoFields({ discount_percent: 0 })).toEqual({
        valid: false,
        field: 'discount_percent',
      })
      expect(normalizeDestinationPromoFields({ discount_percent: 91 })).toEqual({
        valid: false,
        field: 'discount_percent',
      })
      expect(normalizeDestinationPromoFields({ discount_percent: 1.5 })).toEqual({
        valid: false,
        field: 'discount_percent',
      })
    })
  })
})
