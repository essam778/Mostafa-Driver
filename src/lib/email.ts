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
    console.log('[Submarina Trips Dispatch] Invoking booking notification')
  }

  // Invoke Supabase Edge Function `booking-notify` with token only (Edge Function resolves booking from DB)
  try {
    const { data, error } = await supabase.functions.invoke('booking-notify', {
      body: {
        token: payload.token,
      },
    })

    if (error) {
      if (import.meta.env.DEV) {
        console.error('[Submarina Trips Dispatch] Edge function invocation error:', error)
      }
    } else {
      if (import.meta.env.DEV) {
        console.log('[Submarina Trips Dispatch] Edge function response:', data)
      }
      if (data?.email_sent || data?.ok) {
        return true
      }
      if (import.meta.env.DEV) {
        console.warn('[Submarina Trips Dispatch] Edge function completed but email was not confirmed sent:', data)
      }
    }
  } catch (err) {
    if (import.meta.env.DEV) {
      console.error('[Submarina Trips Dispatch] Network or invocation error calling booking-notify:', err)
    }
  }

  return false
}

export type CustomerDecisionEmailResult = 'sent' | 'skipped_no_email' | 'already_sent' | 'failed'

/**
 * Dispatches an email notification to the customer when the driver approves or rejects a booking.
 */
export async function sendCustomerDecisionEmail(token: string): Promise<CustomerDecisionEmailResult> {
  if (import.meta.env.DEV) {
    console.log('[Submarina Trips Dispatch] Invoking customer decision notification')
  }

  try {
    const { data, error } = await supabase.functions.invoke('booking-decision-notify', {
      body: { token },
    })

    if (error) {
      if (import.meta.env.DEV) {
        console.error('[Submarina Trips Dispatch] Customer decision notification invocation error:', error)
      }
      return 'failed'
    }

    if (data?.skipped === 'no_email') {
      return 'skipped_no_email'
    }
    if (data?.skipped === 'already_sent') {
      return 'already_sent'
    }
    if (data?.ok) {
      return 'sent'
    }

    return 'failed'
  } catch (err) {
    if (import.meta.env.DEV) {
      console.error('[Submarina Trips Dispatch] Network or invocation error calling booking-decision-notify:', err)
    }
    return 'failed'
  }
}

