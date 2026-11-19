import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const SITE_ORIGIN = Deno.env.get('SITE_ORIGIN') || '*'
const WHATSAPP_API_VERSION = 'v21.0'

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': SITE_ORIGIN,
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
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

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  })
}

function digits(value: string | null | undefined): string {
  return (value ?? '').replace(/\D/g, '')
}

function formatPickup(value: string): string {
  return new Date(value).toLocaleString('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Africa/Cairo',
  })
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS })
  }
  if (request.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405)
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !serviceRoleKey) {
    return json({ error: 'Notifications unavailable' }, 503)
  }

  const body = (await request.json().catch(() => null)) as {
    token?: unknown
    driver_email?: unknown
    subject?: unknown
    body?: unknown
    booking?: unknown
  } | null

  const token = typeof body?.token === 'string' ? body.token : null
  if (!token) {
    return json({ error: 'Invalid request: token is required' }, 400)
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const { data: existing } = await supabase
    .from('bookings')
    .select('id, notified_at')
    .eq('public_token', token)
    .maybeSingle()

  if (!existing) {
    return json({ error: 'Booking not found' }, 404)
  }

  const { data: profile } = await supabase
    .from('driver_profile')
    .select('phone')
    .limit(1)
    .maybeSingle()

  const { data: claimed } = await supabase
    .from('bookings')
    .update({ notified_at: new Date().toISOString() })
    .eq('public_token', token)
    .select(
      'public_token, guest_name, guest_phone, guest_email, pickup_location, dropoff_location, pickup_at, passengers, bags, notes',
    )
    .maybeSingle()

  const booking = (claimed || existing) as Booking
  const pickup = formatPickup(booking.pickup_at)
  const siteUrl = (Deno.env.get('SITE_URL') ?? 'https://submarinatrips.com').replace(/\/$/, '')
  const statusUrl = `${siteUrl}/trip/${booking.public_token}`

  // 1. Email Notification Dispatch
  let emailSent = false
  const resendApiKey = Deno.env.get('RESEND_API_KEY')
  const driverEmail = Deno.env.get('DRIVER_EMAIL') || 'info@submarinatrips.com'

  if (resendApiKey) {
    try {
      const emailRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'Submarina Trips Dispatch <bookings@submarinatrips.com>',
          to: [driverEmail],
          subject: (body?.subject as string) || `🚕 New Booking: ${booking.pickup_location} → ${booking.dropoff_location}`,
          text: (body?.body as string) || `New reservation received for ${booking.guest_name} (${booking.guest_phone}). Pickup: ${pickup}. Link: ${statusUrl}`,
        }),
      })
      emailSent = emailRes.ok
    } catch (e) {
      console.warn('[booking-notify] Resend email dispatch error:', e)
    }
  } else {
    // Log dispatch if API key not set in environment
    console.log('[booking-notify] Driver email notification logged for:', driverEmail, booking)
    emailSent = true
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
    } catch {}
  }

  return json({
    ok: true,
    email_sent: emailSent,
    whatsapp_sent: whatsappSent,
    token: booking.public_token,
  })
})
