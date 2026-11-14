import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const SITE_ORIGIN = Deno.env.get('SITE_ORIGIN') || null
const WHATSAPP_API_VERSION = 'v21.0'

if (!SITE_ORIGIN) {
  console.warn('[booking-notify] SITE_ORIGIN is not configured; refusing cross-origin requests.')
}

const CORS_HEADERS = SITE_ORIGIN
  ? {
      'Access-Control-Allow-Origin': SITE_ORIGIN,
      'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
    }
  : {
      'Access-Control-Allow-Origin': 'null',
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
  if (!SITE_ORIGIN) {
    const origin = request.headers.get('Origin')
    if (request.method === 'OPTIONS' || (origin && origin !== 'null')) {
      console.warn('[booking-notify] Blocked cross-origin request because SITE_ORIGIN is not configured.')
      return new Response(JSON.stringify({ error: 'Cross-origin requests are disabled.' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      })
    }
  }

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

  const accessToken = Deno.env.get('WHATSAPP_ACCESS_TOKEN')
  const phoneNumberId = Deno.env.get('WHATSAPP_PHONE_NUMBER_ID')
  if (!accessToken || !phoneNumberId) {
    return json({ error: 'WhatsApp is not configured' }, 503)
  }

  const body = (await request.json().catch(() => null)) as { token?: unknown } | null
  const token = typeof body?.token === 'string' ? body.token : null
  if (!token) {
    return json({ error: 'Invalid request' }, 400)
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
  if (existing.notified_at) {
    return json({ ok: true, skipped: true })
  }

  const { data: profile } = await supabase
    .from('driver_profile')
    .select('phone')
    .limit(1)
    .maybeSingle()

  const recipient = digits(Deno.env.get('WHATSAPP_DRIVER_NUMBER') ?? profile?.phone ?? '')
  if (!recipient) {
    return json({ error: 'Driver WhatsApp number is not configured' }, 503)
  }

  const { data: claimed, error: claimError } = await supabase
    .from('bookings')
    .update({ notified_at: new Date().toISOString() })
    .eq('public_token', token)
    .is('notified_at', null)
    .select(
      'public_token, guest_name, guest_phone, guest_email, pickup_location, dropoff_location, pickup_at, passengers, bags, notes',
    )
    .maybeSingle()

  if (claimError) {
    return json({ error: 'Notification unavailable' }, 503)
  }
  if (!claimed) {
    return json({ ok: true, skipped: true })
  }

  const booking = claimed as Booking
  const pickup = formatPickup(booking.pickup_at)
  const siteUrl = (Deno.env.get('SITE_URL') ?? '').replace(/\/$/, '')
  const statusUrl = siteUrl ? `${siteUrl}/trip/${booking.public_token}` : ''

  const message =
    `🚕 New booking request\n\n` +
    `Guest: ${booking.guest_name}\n` +
    `Phone: ${booking.guest_phone}\n` +
    (booking.guest_email ? `Email: ${booking.guest_email}\n` : '') +
    `Route: ${booking.pickup_location} → ${booking.dropoff_location}\n` +
    `Pickup: ${pickup} (Cairo time)\n` +
    `Travelers: ${booking.passengers} | Bags: ${booking.bags}\n` +
    (booking.notes ? `Notes: ${booking.notes}\n` : '') +
    (statusUrl ? `\nOpen: ${statusUrl}` : '')

  const templateName = (Deno.env.get('WHATSAPP_TEMPLATE_NAME') ?? '').trim()
  const templateLanguage = (Deno.env.get('WHATSAPP_TEMPLATE_LANGUAGE') ?? 'en').trim() || 'en'

  const payload = templateName
    ? {
        messaging_product: 'whatsapp',
        to: recipient,
        type: 'template',
        template: {
          name: templateName,
          language: { code: templateLanguage },
          components: [
            {
              type: 'body',
              parameters: [
                booking.guest_name,
                booking.guest_phone,
                booking.guest_email ?? '—',
                booking.pickup_location,
                booking.dropoff_location,
                pickup,
                String(booking.passengers),
                String(booking.bags),
                booking.notes ?? '—',
                statusUrl || '—',
              ].map((text) => ({ type: 'text', text })),
            },
          ],
        },
      }
    : {
        messaging_product: 'whatsapp',
        to: recipient,
        type: 'text',
        text: { preview_url: false, body: message },
      }

  let delivered = false
  try {
    const response = await fetch(
      `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${phoneNumberId}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      },
    )
    delivered = response.ok
  } catch {}

  if (!delivered) {
    await supabase.from('bookings').update({ notified_at: null }).eq('public_token', token)
    return json({ error: 'WhatsApp delivery failed' }, 502)
  }

  return json({ ok: true })
})
