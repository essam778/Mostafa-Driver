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

declare global {
  interface Window {
    emailjs?: {
      send: (serviceId: string, templateId: string, templateParams: Record<string, unknown>) => Promise<unknown>
    }
  }
}

/**
 * Dispatches an email notification to the Submarina Trips driver/dispatch team
 * when a tourist books any trip.
 */
export async function sendDriverBookingEmail(payload: BookingEmailPayload): Promise<boolean> {
  let driverEmail = 'sumbrina.tours@gmail.com'

  // Read configured dispatch notification email dynamically from database
  try {
    const { data: prof } = await supabase.from('driver_profile').select('email').limit(1).maybeSingle()
    if (prof?.email?.trim()) {
      driverEmail = prof.email.trim()
    }
  } catch (e) {
    console.warn('[Submarina Trips Dispatch] Could not fetch driver_profile email, using fallback:', e)
  }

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

  console.log(`[Submarina Trips Dispatch] Invoking booking notification for token: "${payload.token}"`)

  // 1. Invoke Supabase Edge Function `booking-notify`
  try {
    const { data, error } = await supabase.functions.invoke('booking-notify', {
      body: {
        token: payload.token,
        driver_email: driverEmail,
        booking: {
          public_token: payload.token,
          guest_name: payload.guestName,
          guest_email: payload.guestEmail,
          guest_phone: payload.guestPhone,
          pickup_location: payload.pickupLocation,
          dropoff_location: payload.dropoffLocation,
          pickup_at: payload.pickupAt,
          passengers: payload.passengers,
          bags: payload.bags,
          notes: payload.notes,
        },
      },
    })

    if (error) {
      console.error('[Submarina Trips Dispatch] Edge function invocation error:', error)
    } else {
      console.log('[Submarina Trips Dispatch] Edge function response:', data)
      if (data?.email_sent || data?.ok) {
        return true
      }
      console.warn('[Submarina Trips Dispatch] Edge function completed but email was not confirmed sent:', data)
    }
  } catch (err) {
    console.error('[Submarina Trips Dispatch] Network or invocation error calling booking-notify:', err)
  }

  // 2. Direct Webhook / Mailer Fallback (EmailJS if configured)
  try {
    if (typeof window !== 'undefined' && window.emailjs) {
      console.log('[Submarina Trips Dispatch] Attempting EmailJS secondary notification...')
      await window.emailjs.send('default_service', 'booking_template', {
        to_email: driverEmail,
        subject: emailSubject,
        message: emailBodyText,
      })
      console.log('[Submarina Trips Dispatch] EmailJS notification delivered successfully.')
      return true
    }
  } catch (emailJsErr) {
    console.warn('[Submarina Trips Dispatch] EmailJS fallback failed:', emailJsErr)
  }

  return false
}
