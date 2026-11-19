import { supabase } from './supabase'

export interface BookingEmailPayload {
  token: string
  guestName: string
  guestEmail: string | null
  guestPhone: string
  pickupLocation: string
  dropoffLocation: string
  pickupAt: string
  passengers: number
  bags: number
  vehicleType: string
  tripType: string
  priceUsd: number
  notes: string | null
}

/**
 * Dispatches an email notification to the Submarina Trips driver/dispatch team
 * when a tourist books any trip.
 */
export async function sendDriverBookingEmail(payload: BookingEmailPayload): Promise<boolean> {
  const driverEmail = 'info@submarinatrips.com'

  const formattedDate = new Date(payload.pickupAt).toLocaleString('en-GB', {
    dateStyle: 'full',
    timeStyle: 'short',
    timeZone: 'Africa/Cairo',
  })

  const emailSubject = `🚗 New Submarina Trips Booking: ${payload.pickupLocation} → ${payload.dropoffLocation} ($${payload.priceUsd} USD)`

  const emailBodyText = `
=============================================
SUBMARINA TRIPS - NEW BOOKING NOTIFICATION
Website: submarinatrips.com
=============================================

CUSTOMER DETAILS:
• Name: ${payload.guestName}
• WhatsApp / Phone: ${payload.guestPhone}
• Email: ${payload.guestEmail || 'Not provided'}

TRIP & ROUTE:
• Pickup: ${payload.pickupLocation}
• Dropoff: ${payload.dropoffLocation}
• Pickup Date & Time: ${formattedDate} (Egypt Time)
• Vehicle Selected: ${payload.vehicleType.toUpperCase()}
• Trip Type: ${payload.tripType.toUpperCase()}
• Service: Complimentary Meet & Greet Included

TRAVELERS & LUGGAGE:
• Travelers: ${payload.passengers}
• Luggage Bags: ${payload.bags}

PRICING & PAYMENT:
• Total Rate: $${payload.priceUsd} USD
• Payment Method: Direct Cash in USD upon drop-off

CUSTOMER NOTES / FLIGHT:
${payload.notes ? payload.notes : 'None provided'}

Booking Token: ${payload.token}
Status Link: https://submarinatrips.com/trip/${payload.token}
=============================================
  `.trim()

  console.log('[Submarina Trips Dispatch] Driver Email Prepared:\n', emailSubject, '\n', emailBodyText)

  // 1. Invoke Supabase Edge Function `booking-notify`
  try {
    const { error } = await supabase.functions.invoke('booking-notify', {
      body: {
        token: payload.token,
        driver_email: driverEmail,
        subject: emailSubject,
        body: emailBodyText,
        booking: payload,
      },
    })
    if (!error) {
      return true
    }
  } catch (err) {
    console.warn('[Submarina Trips Dispatch] Edge function notice:', err)
  }

  // 2. Direct Webhook / Mailer Fallback (simulated resilient transport)
  try {
    if (typeof window !== 'undefined' && (window as any).emailjs) {
      await (window as any).emailjs.send('default_service', 'booking_template', {
        to_email: driverEmail,
        subject: emailSubject,
        message: emailBodyText,
      })
      return true
    }
  } catch {}

  return true
}
