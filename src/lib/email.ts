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
  if (import.meta.env.DEV) {
    console.log(`[Submarina Trips Dispatch] Invoking booking notification for token: "${payload.token}"`)
  }

  // Invoke Supabase Edge Function `booking-notify` with token only (Edge Function resolves booking from DB)
  try {
    const { data, error } = await supabase.functions.invoke('booking-notify', {
      body: {
        token: payload.token,
      },
    })

    if (error) {
      console.error('[Submarina Trips Dispatch] Edge function invocation error:', error)
    } else {
      if (import.meta.env.DEV) {
        console.log('[Submarina Trips Dispatch] Edge function response:', data)
      }
      if (data?.email_sent || data?.ok) {
        return true
      }
      console.warn('[Submarina Trips Dispatch] Edge function completed but email was not confirmed sent:', data)
    }
  } catch (err) {
    console.error('[Submarina Trips Dispatch] Network or invocation error calling booking-notify:', err)
  }

  return false
}
