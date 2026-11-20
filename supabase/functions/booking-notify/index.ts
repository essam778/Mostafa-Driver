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
  'http://localhost:4173',
]

const WHATSAPP_API_VERSION = 'v21.0'

function getCorsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get('origin') || ''
  const configuredOrigin = Deno.env.get('SITE_ORIGIN')

  const isAllowed =
    ALLOWED_ORIGINS.includes(origin) ||
    origin.endsWith('.vercel.app') ||
    origin === configuredOrigin

  const allowedOrigin = isAllowed
    ? origin
    : (configuredOrigin || 'https://submarinatrips.com')

  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Max-Age': '86400',
  }
}

type Booking = {
  public_token: string
  guest_name: string
  guest_phone: string
  guest_email: string | null
  pickup_location: string
  dropoff_location: string
  pickup_at: string
  passengers: number
  bags: number
  notes: string | null
}

function json(body: unknown, status = 200, request?: Request): Response {
  const corsHeaders = request ? getCorsHeaders(request) : {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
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

function digits(value: string | null | undefined): string {
  return (value ?? '').replace(/\D/g, '')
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

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    if (!supabaseUrl || !serviceRoleKey) {
      console.error('[booking-notify] CRITICAL: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing from environment.')
      return json({ error: 'Notifications unavailable: server configuration missing' }, 503, request)
    }

  const body = (await request.json().catch(() => null)) as {
    token?: unknown
    driver_email?: unknown
    subject?: unknown
    body?: unknown
    booking?: Partial<Booking>
  } | null

  const token = typeof body?.token === 'string' ? body.token.trim() : null
  if (!token) {
    console.warn('[booking-notify] Bad request: "token" parameter is required.')
    return json({ error: 'Invalid request: token is required' }, 400, request)
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  // Query existing booking
  const { data: existing, error: findError } = await supabase
    .from('bookings')
    .select('id, notified_at, public_token, guest_name, guest_phone, guest_email, pickup_location, dropoff_location, pickup_at, passengers, bags, notes')
    .eq('public_token', token)
    .maybeSingle()

  if (findError) {
    console.error(`[booking-notify] Database error querying booking for token "${token}":`, findError)
  }

  const fallbackBooking = body?.booking
  if (!existing && !fallbackBooking) {
    console.warn(`[booking-notify] Booking not found in database for token: "${token}"`)
    return json({ error: 'Booking not found' }, 404, request)
  }

  // Read driver profile for recipient email & phone
  const { data: profile, error: profileError } = await supabase
    .from('driver_profile')
    .select('phone, email')
    .limit(1)
    .maybeSingle()

  if (profileError) {
    console.warn('[booking-notify] Notice: Could not read driver_profile:', profileError)
  }

  // Update notified_at if booking exists in database
  if (existing) {
    try {
      await supabase
        .from('bookings')
        .update({ notified_at: new Date().toISOString() })
        .eq('public_token', token)
    } catch (err) {
      console.warn('[booking-notify] Notice: Could not update notified_at timestamp:', err)
    }
  }

  const booking = (existing || fallbackBooking) as Booking
  const pickup = formatPickup(booking.pickup_at)
  const siteUrl = (Deno.env.get('SITE_URL') ?? 'https://submarinatrips.com').replace(/\/$/, '')
  const statusUrl = `${siteUrl}/trip/${booking.public_token}`

  // 1. Email Notification Dispatch via Resend
  let emailSent = false
  let emailErrorDetails: unknown = null
  const resendApiKey = Deno.env.get('RESEND_API_KEY')?.trim()

  const defaultDriverEmail = 'sumbrina.tours@gmail.com'
  const driverEmail =
    profile?.email?.trim() ||
    Deno.env.get('DRIVER_EMAIL')?.trim() ||
    (typeof body?.driver_email === 'string' && body.driver_email.trim() ? body.driver_email.trim() : null) ||
    defaultDriverEmail

  const verifiedSubject = `🚕 New Submarina Trips Booking: ${booking.pickup_location} → ${booking.dropoff_location}`
  const verifiedBody = `
SUBMARINA TRIPS - NEW BOOKING NOTIFICATION
=============================================
CUSTOMER DETAILS:
• Name: ${booking.guest_name}
• WhatsApp / Phone: ${booking.guest_phone}
• Email: ${booking.guest_email || 'Not provided'}

TRIP & ROUTE:
• Pickup: ${booking.pickup_location}
• Dropoff: ${booking.dropoff_location}
• Pickup Date & Time: ${pickup} (Egypt Time)
• Travelers: ${booking.passengers}
• Luggage Bags: ${booking.bags}
• Notes: ${booking.notes || 'None provided'}

Manage / View Status: ${statusUrl}
=============================================
  `.trim()

  if (resendApiKey) {
    const envFromEmail = Deno.env.get('RESEND_FROM_EMAIL')?.trim()
    const fromAddress = envFromEmail || 'Submarina Trips <info@submarinatrips.com>'

    console.log(`[booking-notify] Dispatching Resend email for token "${booking.public_token}":`)
    console.log(`  - To: ${driverEmail}`)
    console.log(`  - From: ${fromAddress}`)

    try {
      let emailRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [driverEmail],
          subject: verifiedSubject,
          text: verifiedBody,
        }),
      })

      if (!emailRes.ok) {
        const errText = await emailRes.text().catch(() => 'unknown error')
        console.error(`[booking-notify] Primary Resend send failed (status ${emailRes.status}) with from="${fromAddress}":`, errText)
        emailErrorDetails = { status: emailRes.status, response: errText, sender: fromAddress }

        // If domain is unverified on Resend, automatically fallback to Resend verified test address
        if (!fromAddress.includes('onboarding@resend.dev')) {
          console.log('[booking-notify] Retrying Resend dispatch with fallback sender: "Submarina Trips <onboarding@resend.dev>"')
          const fallbackRes = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${resendApiKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              from: 'Submarina Trips <onboarding@resend.dev>',
              to: [driverEmail],
              subject: verifiedSubject,
              text: verifiedBody,
            }),
          })

          if (fallbackRes.ok) {
            emailSent = true
            const fallbackJson = await fallbackRes.json().catch(() => ({}))
            console.log('[booking-notify] Resend email successfully delivered via fallback sender:', fallbackJson)
          } else {
            const fallbackErr = await fallbackRes.text().catch(() => 'unknown error')
            console.error(`[booking-notify] Fallback Resend dispatch also failed (status ${fallbackRes.status}):`, fallbackErr)
            emailErrorDetails = {
              status: fallbackRes.status,
              response: fallbackErr,
              primary_error: errText,
              sender: 'onboarding@resend.dev',
            }
          }
        }
      } else {
        emailSent = true
        const successData = await emailRes.json().catch(() => ({}))
        console.log('[booking-notify] Resend email successfully delivered:', successData)
      }
    } catch (e) {
      console.error('[booking-notify] Network exception calling Resend API:', e)
      emailErrorDetails = String(e)
    }
  } else {
    console.error('[booking-notify] Missing RESEND_API_KEY environment variable. Email could not be sent.')
    emailErrorDetails = 'Missing RESEND_API_KEY environment variable in Supabase'
  }

  // 2. WhatsApp Notification (optional if configured)
  let whatsappSent = false
  const accessToken = Deno.env.get('WHATSAPP_ACCESS_TOKEN')
  const phoneNumberId = Deno.env.get('WHATSAPP_PHONE_NUMBER_ID')
  const recipient = digits(Deno.env.get('WHATSAPP_DRIVER_NUMBER') ?? profile?.phone ?? '')

  if (accessToken && phoneNumberId && recipient) {
    const message =
      `🚕 Submarina Trips - New booking\n\n` +
      `Guest: ${booking.guest_name}\n` +
      `Phone: ${booking.guest_phone}\n` +
      (booking.guest_email ? `Email: ${booking.guest_email}\n` : '') +
      `Route: ${booking.pickup_location} → ${booking.dropoff_location}\n` +
      `Pickup: ${pickup} (Cairo time)\n` +
      `Travelers: ${booking.passengers} | Bags: ${booking.bags}\n` +
      (booking.notes ? `Details: ${booking.notes}\n` : '') +
      `\nOpen: ${statusUrl}`

    try {
      const waRes = await fetch(
        `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${phoneNumberId}/messages`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            to: recipient,
            type: 'text',
            text: { preview_url: false, body: message },
          }),
        },
      )
      whatsappSent = waRes.ok
      if (!waRes.ok) {
        const waErr = await waRes.text().catch(() => '')
        console.warn('[booking-notify] WhatsApp dispatch returned error:', waErr)
      }
    } catch (waErr) {
      console.warn('[booking-notify] WhatsApp dispatch exception:', waErr)
    }
  }

    return json(
      {
        ok: emailSent,
        email_sent: emailSent,
        whatsapp_sent: whatsappSent,
        token: booking.public_token,
        recipient: driverEmail,
        error: emailSent ? null : emailErrorDetails,
      },
      200,
      request
    )
  } catch (fatalErr: unknown) {
    console.error('[booking-notify] Fatal unhandled exception:', fatalErr)
    return json(
      {
        ok: false,
        email_sent: false,
        error: fatalErr instanceof Error ? fatalErr.message : String(fatalErr),
      },
      500,
      request
    )
  }
})
