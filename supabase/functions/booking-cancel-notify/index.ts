// @ts-nocheck
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

declare const Deno: {
  env: {
    get: (key: string) => string | undefined
  }
  serve: (handler: (request: Request) => Promise<Response> | Response) => void
}

const ALLOWED_ORIGINS = [
  'https://submarinatrips.com',
  'https://www.submarinatrips.com',
  'http://localhost:5173',
]

function getCorsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get('origin') || ''
  const configuredOrigin = Deno.env.get('SITE_ORIGIN')?.trim()

  const isAllowed =
    ALLOWED_ORIGINS.includes(origin) ||
    (Boolean(configuredOrigin) && origin === configuredOrigin)

  const allowedOrigin = isAllowed ? origin : 'https://www.submarinatrips.com'

  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
  }
}

function json(body: unknown, status = 200, request?: Request): Response {
  const corsHeaders = request ? getCorsHeaders(request) : {
    'Access-Control-Allow-Origin': 'https://www.submarinatrips.com',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  }

  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  })
}

function formatPickup(value: string): string {
  try {
    return new Date(value).toLocaleString('en-GB', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Africa/Cairo',
    })
  } catch {
    return value
  }
}

function sanitizeHeader(str: string | null | undefined): string {
  if (!str) return ''
  return str.replace(/[\r\n\t]+/g, ' ').trim()
}

Deno.serve(async (request: Request) => {
  const corsHeaders = getCorsHeaders(request)

  // Handle CORS preflight explicitly returning 200 OK
  if (request.method === 'OPTIONS') {
    return new Response('ok', {
      status: 200,
      headers: {
        ...corsHeaders,
        'Content-Type': 'text/plain',
      },
    })
  }

  if (request.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405, request)
  }

  let token: string | null = null
  let claimSucceeded = false
  let supabaseClient: any = null

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    if (!supabaseUrl || !serviceRoleKey) {
      console.error('[booking-cancel-notify] CRITICAL: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing.')
      return json({ error: 'Notifications unavailable: server configuration missing' }, 503, request)
    }

    const body = (await request.json().catch(() => null)) as {
      token?: unknown
    } | null

    token = typeof body?.token === 'string' ? body.token.trim() : null
    if (!token) {
      console.warn('[booking-cancel-notify] Bad request: "token" parameter is required.')
      return json({ error: 'Invalid request: token is required' }, 400, request)
    }

    supabaseClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    // 1. Load booking by public_token with the service role
    const { data: existingBooking, error: fetchError } = await supabaseClient
      .from('bookings')
      .select('id, status, public_token, cancel_notified_at')
      .eq('public_token', token)
      .maybeSingle()

    if (fetchError) {
      console.error('[booking-cancel-notify] Database error fetching booking:', fetchError)
      return json({ error: 'Internal server error' }, 500, request)
    }

    if (!existingBooking) {
      console.warn(`[booking-cancel-notify] Booking not found for token: "${token}"`)
      return json({ error: 'Booking not found' }, 404, request)
    }

    // 2. If status is not 'cancelled', return 200 { ok: true, skipped: 'status' } and send nothing
    if (existingBooking.status !== 'cancelled') {
      return json({ ok: true, skipped: 'status' }, 200, request)
    }

    // 3. Atomic claim BEFORE sending: update cancel_notified_at only if it is currently null
    const { data: booking, error: claimError } = await supabaseClient
      .from('bookings')
      .update({ cancel_notified_at: new Date().toISOString() })
      .eq('public_token', token)
      .eq('status', 'cancelled')
      .is('cancel_notified_at', null)
      .select('id, public_token, guest_name, guest_phone, guest_email, pickup_location, dropoff_location, pickup_at, vehicle_type, trip_type, price_usd, final_price_egp, est_price_egp, status, cancel_notified_at')
      .maybeSingle()

    if (claimError) {
      console.error('[booking-cancel-notify] Database error claiming cancellation token:', claimError)
      return json({ error: 'Internal server error' }, 500, request)
    }

    // If no row returned, cancellation notification was already claimed/sent
    if (!booking) {
      console.log(`[booking-cancel-notify] Cancellation for token "${token}" was already notified or not cancelled.`)
      return json({ ok: true, skipped: 'already_notified' }, 200, request)
    }

    claimSucceeded = true

    // 4. Resolve driver recipient email (driver_profile -> env DRIVER_EMAIL -> fallback default)
    const { data: profile, error: profileError } = await supabaseClient
      .from('driver_profile')
      .select('phone, email')
      .limit(1)
      .maybeSingle()

    if (profileError) {
      console.warn('[booking-cancel-notify] Notice: Could not read driver_profile:', profileError)
    }

    const defaultDriverEmail = 'submarinatrips@gmail.com'
    const driverEmail =
      profile?.email?.trim() ||
      Deno.env.get('DRIVER_EMAIL')?.trim() ||
      defaultDriverEmail

    // 5. Construct email details
    const pickupTime = formatPickup(booking.pickup_at)
    const siteUrl = (Deno.env.get('SITE_URL') ?? 'https://www.submarinatrips.com').replace(/\/$/, '')
    const dashboardUrl = `${siteUrl}/admin`

    const priceText =
      booking.price_usd != null && Number(booking.price_usd) > 0
        ? `$${booking.price_usd} USD`
        : booking.final_price_egp != null && Number(booking.final_price_egp) > 0
        ? `$${booking.final_price_egp} USD`
        : booking.est_price_egp != null && Number(booking.est_price_egp) > 0
        ? `$${booking.est_price_egp} USD`
        : 'Quote on request'

    const vehicleTripText = [
      booking.vehicle_type ? booking.vehicle_type.toUpperCase() : 'SEDAN',
      booking.trip_type ? booking.trip_type.replace('-', ' ').toUpperCase() : 'ONE-WAY',
    ].join(' · ')

    const cleanPickup = sanitizeHeader(booking.pickup_location)
    const cleanDropoff = sanitizeHeader(booking.dropoff_location)
    const subject = sanitizeHeader(`❌ Booking Cancelled by Customer: ${cleanPickup} → ${cleanDropoff}`)

    const textBody = `
SUBMARINA TRIPS - BOOKING CANCELLED BY GUEST
=============================================
A customer has cancelled their reservation.

CUSTOMER DETAILS:
• Name: ${booking.guest_name}
• Phone / WhatsApp: ${booking.guest_phone}
• Email: ${booking.guest_email || 'Not provided'}

TRIP & ROUTE:
• Route: ${booking.pickup_location} → ${booking.dropoff_location}
• Pickup Date & Time: ${pickupTime} (Cairo Time)
• Vehicle & Trip: ${vehicleTripText}
• Price: ${priceText}

MANAGE IN DISPATCH HUB:
${dashboardUrl}
=============================================
`.trim()

    // 6. Resend email dispatch with fallback sender
    let emailSent = false
    const resendApiKey = Deno.env.get('RESEND_API_KEY')?.trim()

    if (resendApiKey) {
      const envFromEmail = Deno.env.get('RESEND_FROM_EMAIL')?.trim()
      const fromAddress = envFromEmail || 'Submarina Trips <info@submarinatrips.com>'

      try {
        const emailRes = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: fromAddress,
            to: [driverEmail],
            subject,
            text: textBody,
          }),
        })

        if (!emailRes.ok) {
          const errText = await emailRes.text().catch(() => 'unknown error')
          console.error(`[booking-cancel-notify] Resend send failed (${emailRes.status}):`, errText)
        } else {
          emailSent = true
        }
      } catch (sendErr) {
        console.error('[booking-cancel-notify] Network exception sending email via Resend:', sendErr)
      }
    } else {
      console.error('[booking-cancel-notify] Missing RESEND_API_KEY environment variable.')
    }

    // 7. Rollback claim if email failed to send
    if (!emailSent) {
      console.warn(`[booking-cancel-notify] Email send failed. Rolling back cancel_notified_at for token: "${token}"`)
      try {
        await supabaseClient
          .from('bookings')
          .update({ cancel_notified_at: null })
          .eq('public_token', token)
      } catch (rbErr) {
        console.error('[booking-cancel-notify] Rollback claim failed:', rbErr)
      }

      return json({ ok: false, error: 'Email delivery failed' }, 502, request)
    }

    // 8. Clean response without any personal data
    return json({ ok: true }, 200, request)
  } catch (fatalErr: unknown) {
    console.error('[booking-cancel-notify] Fatal unhandled exception:', fatalErr)

    // Rollback atomic claim if an unexpected exception occurred after claiming
    if (claimSucceeded && supabaseClient && token) {
      try {
        await supabaseClient
          .from('bookings')
          .update({ cancel_notified_at: null })
          .eq('public_token', token)
      } catch (rbErr) {
        console.error('[booking-cancel-notify] Rollback in outer catch failed:', rbErr)
      }
    }

    return json({ ok: false, error: 'Internal server error' }, 500, request)
  }
})
