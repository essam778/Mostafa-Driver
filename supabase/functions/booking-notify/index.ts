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

const WHATSAPP_API_VERSION = 'v21.0'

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

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    if (!supabaseUrl || !serviceRoleKey) {
      console.error('[booking-notify] CRITICAL: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing from environment.')
      return json({ error: 'Notifications unavailable: server configuration missing' }, 503, request)
    }

    // Strict Authorization: Require service_role key OR authenticated driver admin JWT
    const authHeader = request.headers.get('authorization') || request.headers.get('Authorization') || ''
    const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i)
    if (!bearerMatch) {
      console.warn('[booking-notify] Unauthorized: Missing or malformed Authorization header.')
      return json({ error: 'Unauthorized' }, 401, request)
    }

    const bearerToken = bearerMatch[1].trim()
    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    let isAuthorized = false
    if (bearerToken === serviceRoleKey) {
      // 1. Internal server-to-server dispatch (e.g. from create-booking-secure)
      isAuthorized = true
    } else {
      // 2. Authenticated driver admin JWT (e.g. from Driver Dashboard "Retry Email")
      try {
        const { data: userData, error: userError } = await supabase.auth.getUser(bearerToken)
        if (!userError && userData?.user?.id) {
          const { data: adminRecord, error: adminError } = await supabase
            .from('driver_admins')
            .select('user_id')
            .eq('user_id', userData.user.id)
            .maybeSingle()

          if (!adminError && adminRecord) {
            isAuthorized = true
          }
        }
      } catch (authErr) {
        console.warn('[booking-notify] Error validating driver token:', authErr)
      }
    }

    if (!isAuthorized) {
      console.warn('[booking-notify] Forbidden/Unauthorized: Caller is neither service_role nor driver admin.')
      return json({ error: 'Unauthorized' }, 401, request)
    }

    const body = (await request.json().catch(() => null)) as {
      token?: unknown
    } | null

    token = typeof body?.token === 'string' ? body.token.trim() : null
    if (!token) {
      console.warn('[booking-notify] Bad request: "token" parameter is required.')
      return json({ error: 'Invalid request: token is required' }, 400, request)
    }

    // 1. Atomic claim: update notified_at only if it is currently null
    const { data: booking, error: claimError } = await supabase
      .from('bookings')
      .update({ notified_at: new Date().toISOString() })
      .eq('public_token', token)
      .is('notified_at', null)
      .select('id, notified_at, public_token, guest_name, guest_phone, guest_email, pickup_location, dropoff_location, pickup_at, passengers, bags, notes')
      .maybeSingle()

    if (claimError) {
      console.error('[booking-notify] Database error claiming booking token:', claimError)
      return json({ error: 'Internal server error' }, 500, request)
    }

    // 2. If no row returned, check if booking exists or was already notified
    if (!booking) {
      const { data: existingCheck, error: checkError } = await supabase
        .from('bookings')
        .select('id, notified_at')
        .eq('public_token', token)
        .maybeSingle()

      if (checkError) {
        console.error('[booking-notify] Database error checking existing booking token:', checkError)
        return json({ error: 'Internal server error' }, 500, request)
      }

      if (!existingCheck) {
        console.warn(`[booking-notify] Booking token not found in database: "${token}"`)
        return json({ error: 'Booking not found' }, 404, request)
      }

      // Booking exists but was already claimed/notified: idempotent no-op
      console.log(`[booking-notify] Booking token "${token}" was already notified. Skipping email dispatch.`)
      return json({ ok: true, already_notified: true, token }, 200, request)
    }

    // 3. Read driver profile for recipient email & phone (Service Role bypasses RLS)
    const { data: profile, error: profileError } = await supabase
      .from('driver_profile')
      .select('phone, email')
      .limit(1)
      .maybeSingle()

    if (profileError) {
      console.warn('[booking-notify] Notice: Could not read driver_profile:', profileError)
    }

    const pickup = formatPickup(booking.pickup_at)
    const siteUrl = (Deno.env.get('SITE_URL') ?? 'https://www.submarinatrips.com').replace(/\/$/, '')
    const statusUrl = `${siteUrl}/trip/${booking.public_token}`

    // 4. Resolve recipient driver email strictly server-side (profile -> env -> fallback)
    const defaultDriverEmail = 'submarinatrips@gmail.com'
    const driverEmail =
      profile?.email?.trim() ||
      Deno.env.get('DRIVER_EMAIL')?.trim() ||
      defaultDriverEmail

    // 5. Sanitize subject against Header Injection (strip CR/LF)
    const cleanPickup = sanitizeHeader(booking.pickup_location)
    const cleanDropoff = sanitizeHeader(booking.dropoff_location)
    const verifiedSubject = `🚕 New Submarina Trips Booking: ${cleanPickup} → ${cleanDropoff}`

    // 6. Plain text email body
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

    // 7. Email Notification Dispatch via Resend
    let emailSent = false
    const resendApiKey = Deno.env.get('RESEND_API_KEY')?.trim()

    if (resendApiKey) {
      const envFromEmail = Deno.env.get('RESEND_FROM_EMAIL')?.trim()
      const fromAddress = envFromEmail || 'Submarina Trips <info@submarinatrips.com>'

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
          console.error(`[booking-notify] Primary Resend send failed (status ${emailRes.status}):`, errText)

          // Fallback to Resend verified test address if custom domain is unverified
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
            } else {
              const fallbackErr = await fallbackRes.text().catch(() => 'unknown error')
              console.error(`[booking-notify] Fallback Resend dispatch failed (status ${fallbackRes.status}):`, fallbackErr)
            }
          }
        } else {
          emailSent = true
        }
      } catch (e) {
        console.error('[booking-notify] Network exception calling Resend API:', e)
      }
    } else {
      console.error('[booking-notify] Missing RESEND_API_KEY environment variable. Email could not be sent.')
    }

    // 8. WhatsApp Notification (optional if configured)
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
          console.warn('[booking-notify] WhatsApp dispatch returned error status:', waRes.status)
        }
      } catch (waErr) {
        console.warn('[booking-notify] WhatsApp dispatch exception:', waErr)
      }
    }

    // 9. Rollback atomic claim if email failed to send, allowing a clean retry
    if (!emailSent) {
      console.warn(`[booking-notify] Email send failed. Rolling back notified_at for token "${token}".`)
      try {
        await supabase
          .from('bookings')
          .update({ notified_at: null })
          .eq('public_token', token)
      } catch (rollbackErr) {
        console.error('[booking-notify] Rollback of notified_at failed:', rollbackErr)
      }
    }

    // 10. Minimal response without PII, recipient email, or provider internal error strings
    return json(
      {
        ok: emailSent,
        token: booking.public_token,
      },
      emailSent ? 200 : 502,
      request
    )
  } catch (fatalErr: unknown) {
    console.error('[booking-notify] Fatal unhandled exception:', fatalErr)
    return json(
      {
        ok: false,
        token: token || undefined,
      },
      500,
      request
    )
  }
})
