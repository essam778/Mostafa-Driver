/**
 * Global application constants for Submarina Trips.
 * Single source of truth for frontend contact info, limits, and runtime configuration.
 */

export const APP_CONFIG = {
  // Official driver contact details
  driverPhone: '201010846281',
  driverPhoneFormatted: '+201010846281',
  driverPhoneDisplay: '+20 101 084 6281',

  // Official emails
  supportEmail: 'submarinatrips@gmail.com',
  infoEmail: 'info@submarinatrips.com',

  // Production site URL
  siteUrl: 'https://www.submarinatrips.com',

  // Capacity & baggage constraints
  maxPassengers: 15,
  minPassengers: 1,
  maxBags: 15,
  minBags: 0,

  // Animation & slideshow intervals (ms)
  heroSlideIntervalMs: 4500,
  heroInitialDelayMs: 2000,

  // Submission timeouts (ms)
  bookingSubmitTimeoutMs: 15000,
} as const

export const {
  driverPhone: DRIVER_PHONE,
  driverPhoneFormatted: DRIVER_PHONE_FORMATTED,
  driverPhoneDisplay: DRIVER_PHONE_DISPLAY,
  supportEmail: SUPPORT_EMAIL,
  infoEmail: INFO_EMAIL,
  siteUrl: SITE_URL,
  maxPassengers: MAX_PASSENGERS,
  minPassengers: MIN_PASSENGERS,
  maxBags: MAX_BAGS,
  minBags: MIN_BAGS,
  heroSlideIntervalMs: HERO_SLIDE_INTERVAL_MS,
  heroInitialDelayMs: HERO_INITIAL_DELAY_MS,
  bookingSubmitTimeoutMs: BOOKING_SUBMIT_TIMEOUT_MS,
} = APP_CONFIG
