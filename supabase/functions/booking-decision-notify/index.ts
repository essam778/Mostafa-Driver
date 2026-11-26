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

function digits(value: string | null | undefined): string {
  return (value ?? '').replace(/\D/g, '')
}

function sanitizeHeader(str: string | null | undefined): string {
  if (!str) return ''
  return str.replace(/[\r\n\t]+/g, ' ').trim()
}

function escapeHtml(str: string | null | undefined): string {
  if (!str) return ''
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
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

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Legacy booking rows may store amounts in Egyptian Pounds (EGP > 1000); only display plausible USD values
const MAX_PLAUSIBLE_USD = 1000

Deno.serve(async (request: Request) => {
  const corsHeaders = getCorsHeaders(request)

  // Handle CORS preflight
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
  let previousStatus: string | null = null
  let previousAt: string | null = null
  let supabaseClient: any = null

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    if (!supabaseUrl || !serviceRoleKey) {
      console.error('[booking-decision-notify] CRITICAL: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing.')
      return json({ error: 'Notification service unconfigured' }, 503, request)
    }

    supabaseClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    // 1. Strict Authentication & Authorization: Driver JWT -> driver_admins table
    const authHeader = request.headers.get('authorization') || ''
    const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i)
    if (!bearerMatch) {
      return json({ ok: false, error: 'Unauthorized' }, 401, request)
    }

    const jwt = bearerMatch[1].trim()
    const { data: userData, error: userError } = await supabaseClient.auth.getUser(jwt)
    if (userError || !userData?.user?.id) {
      return json({ ok: false, error: 'Unauthorized' }, 401, request)
    }

    const { data: adminRecord, error: adminError } = await supabaseClient
      .from('driver_admins')
      .select('user_id')
      .eq('user_id', userData.user.id)
      .maybeSingle()

    if (adminError || !adminRecord) {
      return json({ ok: false, error: 'Forbidden' }, 403, request)
    }

    // 2. Input validation: token only
    const body = (await request.json().catch(() => null)) as { token?: unknown } | null
    token = typeof body?.token === 'string' ? body.token.trim() : null
    if (!token) {
      return json({ ok: false, error: 'Invalid request: token is required' }, 400, request)
    }

    // 3. Load booking row using Service Role
    const { data: booking, error: fetchError } = await supabaseClient
      .from('bookings')
      .select('id, public_token, status, guest_name, guest_phone, guest_email, pickup_location, dropoff_location, pickup_at, passengers, bags, notes, driver_note, final_price_egp, vehicle_type, customer_notified_status, customer_notified_at')
      .eq('public_token', token)
      .maybeSingle()

    if (fetchError) {
      console.error('[booking-decision-notify] DB error reading booking:', fetchError)
      return json({ ok: false, error: 'Internal server error' }, 500, request)
    }

    if (!booking) {
      return json({ ok: false, error: 'Booking not found' }, 404, request)
    }

    // 4. Decision check: only act on approved or rejected
    if (booking.status !== 'approved' && booking.status !== 'rejected') {
      return json({ ok: true, skipped: 'status' }, 200, request)
    }

    // 5. Customer email validation
    const guestEmail = (booking.guest_email || '').trim()
    if (!guestEmail || !EMAIL_REGEX.test(guestEmail)) {
      return json({ ok: true, skipped: 'no_email' }, 200, request)
    }

    // Fast check: already notified for this exact decision status
    if (booking.customer_notified_status === booking.status) {
      return json({ ok: true, skipped: 'already_sent' }, 200, request)
    }

    // 6. Atomic Idempotency Claim: claim BEFORE sending
    const targetStatus = booking.status
    previousStatus = booking.customer_notified_status ?? null
    previousAt = booking.customer_notified_at ?? null

    const { data: claimedBooking, error: claimError } = await supabaseClient
      .from('bookings')
      .update({
        customer_notified_status: targetStatus,
        customer_notified_at: new Date().toISOString(),
      })
      .eq('public_token', token)
      .eq('status', targetStatus)
      .or(`customer_notified_status.is.null,customer_notified_status.neq.${targetStatus}`)
      .select('id, public_token, status, guest_name, guest_phone, guest_email, pickup_location, dropoff_location, pickup_at, passengers, bags, notes, driver_note, final_price_egp, vehicle_type, customer_notified_status, customer_notified_at')
      .maybeSingle()

    if (claimError) {
      console.error('[booking-decision-notify] Error claiming booking notification:', claimError)
      return json({ ok: false, error: 'Internal server error' }, 500, request)
    }

    if (!claimedBooking) {
      return json({ ok: true, skipped: 'already_sent' }, 200, request)
    }

    claimSucceeded = true

    // 7. Resolve driver contact details for customer WhatsApp reference
    const { data: profile } = await supabaseClient
      .from('driver_profile')
      .select('phone')
      .limit(1)
      .maybeSingle()

    const rawPhone = profile?.phone || '201010846281'
    let phoneDigits = digits(rawPhone) || '201010846281'
    if (phoneDigits.startsWith('0')) {
      phoneDigits = '2' + phoneDigits
    }
    const waLink = `https://wa.me/${phoneDigits}`

    const siteUrl = (Deno.env.get('SITE_URL') ?? 'https://www.submarinatrips.com').replace(/\/$/, '')
    const tripUrl = `${siteUrl}/trip/${claimedBooking.public_token}`
    const pickupFormatted = formatPickup(claimedBooking.pickup_at)
    const guestFirstName = (claimedBooking.guest_name || 'Traveler').trim().split(/\s+/)[0] || 'Traveler'
    const vehicleName = claimedBooking.vehicle_type ? claimedBooking.vehicle_type.toUpperCase() : 'Private Vehicle'
    const isApproved = targetStatus === 'approved'

    // Pricing display: USD cash directly to driver (omit if missing, zero, or legacy EGP value)
    const rawPrice = claimedBooking.final_price_egp
    const isPlausiblePrice =
      typeof rawPrice === 'number' && !isNaN(rawPrice) && rawPrice > 0 && rawPrice <= MAX_PLAUSIBLE_USD
    const confirmedPriceDisplay = isPlausiblePrice
      ? `$${rawPrice} USD (cash, paid directly to the driver)`
      : null

    // 8. Construct Subject & Bodies (Mobile-friendly HTML + clean Text)
    const subject = isApproved
      ? sanitizeHeader('Your ride is confirmed - Submarina Trips')
      : sanitizeHeader('Update on your booking request - Submarina Trips')

    let textBody = ''
    let htmlBody = ''

    if (isApproved) {
      textBody = [
        `Hello ${guestFirstName},`,
        '',
        `Great news! Your booking with Submarina Trips has been confirmed.`,
        '',
        `TRIP DETAILS:`,
        `• Route: ${claimedBooking.pickup_location} → ${claimedBooking.dropoff_location}`,
        `• Date & Time: ${pickupFormatted} (Egypt Time)`,
        `• Passengers: ${claimedBooking.passengers}`,
        `• Vehicle: ${vehicleName}`,
        confirmedPriceDisplay ? `• Confirmed Price: ${confirmedPriceDisplay}` : '',
        claimedBooking.driver_note ? `• Driver Note: ${claimedBooking.driver_note}` : '',
        '',
        `Track your trip status online:`,
        `${tripUrl}`,
        '',
        `Chat with your driver directly on WhatsApp:`,
        `${waLink}`,
        '',
        `Payment is cash only upon arrival. Have a wonderful journey with Submarina Trips!`,
      ]
        .filter(Boolean)
        .join('\n')

      htmlBody = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1e293b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8fafc;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width:560px;background-color:#ffffff;border-radius:16px;border:1px solid #e2e8f0;overflow:hidden;box-shadow:0 4px 6px -1px rgba(0,0,0,0.05);">
          <!-- Header -->
          <tr>
            <td style="background-color:#0f172a;padding:24px 28px;text-align:center;">
              <h1 style="margin:0;font-size:22px;font-weight:800;color:#ffffff;letter-spacing:0.5px;">SUBMARINA TRIPS</h1>
              <p style="margin:4px 0 0 0;font-size:12px;color:#94a3b8;text-transform:uppercase;letter-spacing:1px;">Private Chauffeur &amp; Tourism Transfers</p>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:28px 24px;">
              <div style="background-color:#ecfdf5;border:1px solid #a7f3d0;border-radius:12px;padding:14px 16px;margin-bottom:24px;">
                <p style="margin:0;font-size:15px;font-weight:700;color:#065f46;">✓ Your ride is confirmed!</p>
                <p style="margin:4px 0 0 0;font-size:13px;color:#047857;">Hello ${escapeHtml(guestFirstName)}, your driver has approved your booking and is ready for your pickup.</p>
              </div>

              <h2 style="margin:0 0 14px 0;font-size:14px;text-transform:uppercase;letter-spacing:0.8px;color:#64748b;font-weight:700;">Trip Summary</h2>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:13px;line-height:1.6;margin-bottom:24px;">
                <tr>
                  <td style="padding:8px 0;color:#64748b;width:120px;vertical-align:top;">Route:</td>
                  <td style="padding:8px 0;font-weight:700;color:#0f172a;">${escapeHtml(claimedBooking.pickup_location)} &rarr; ${escapeHtml(claimedBooking.dropoff_location)}</td>
                </tr>
                <tr>
                  <td style="padding:8px 0;color:#64748b;vertical-align:top;">Date &amp; Time:</td>
                  <td style="padding:8px 0;font-weight:700;color:#0f172a;">${escapeHtml(pickupFormatted)} <span style="font-size:11px;color:#64748b;font-weight:normal;">(Egypt Time)</span></td>
                </tr>
                <tr>
                  <td style="padding:8px 0;color:#64748b;vertical-align:top;">Passengers:</td>
                  <td style="padding:8px 0;color:#0f172a;">${escapeHtml(String(claimedBooking.passengers))}</td>
                </tr>
                <tr>
                  <td style="padding:8px 0;color:#64748b;vertical-align:top;">Vehicle:</td>
                  <td style="padding:8px 0;color:#0f172a;">${escapeHtml(vehicleName)}</td>
                </tr>
                ${
                  confirmedPriceDisplay
                    ? `<tr>
                  <td style="padding:8px 0;color:#64748b;vertical-align:top;">Confirmed Price:</td>
                  <td style="padding:8px 0;font-weight:800;color:#059669;font-size:15px;">${escapeHtml(confirmedPriceDisplay)}</td>
                </tr>`
                    : ''
                }
                ${
                  claimedBooking.driver_note
                    ? `<tr>
                  <td style="padding:8px 0;color:#64748b;vertical-align:top;">Driver Note:</td>
                  <td style="padding:8px 0;color:#0f172a;background-color:#f1f5f9;border-radius:6px;padding:6px 10px;">${escapeHtml(claimedBooking.driver_note)}</td>
                </tr>`
                    : ''
                }
              </table>

              <!-- Call to actions -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:16px;">
                <tr>
                  <td align="center" style="padding-bottom:10px;">
                    <a href="${tripUrl}" target="_blank" style="display:inline-block;background-color:#0284c7;color:#ffffff;font-size:14px;font-weight:700;text-decoration:none;padding:12px 24px;border-radius:10px;text-align:center;">View Trip Details Online</a>
                  </td>
                </tr>
                <tr>
                  <td align="center">
                    <a href="${waLink}" target="_blank" style="display:inline-block;background-color:#25d366;color:#ffffff;font-size:13px;font-weight:700;text-decoration:none;padding:10px 20px;border-radius:10px;text-align:center;">Chat with Driver on WhatsApp</a>
                  </td>
                </tr>
              </table>

              <p style="margin:20px 0 0 0;font-size:12px;color:#64748b;text-align:center;line-height:1.5;">
                Payment is cash only upon arrival directly to the driver.<br>If you need to make changes, please message via WhatsApp.
              </p>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="background-color:#f1f5f9;padding:16px 24px;text-align:center;border-top:1px solid #e2e8f0;">
              <p style="margin:0;font-size:11px;color:#94a3b8;">Submarina Trips &bull; Luxor &amp; Egypt Private Transfers</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
    } else {
      // REJECTED
      textBody = [
        `Hello ${guestFirstName},`,
        '',
        `Thank you for your booking request with Submarina Trips.`,
        '',
        `Unfortunately, we are unable to accept your reservation for the requested time:`,
        `• Route: ${claimedBooking.pickup_location} → ${claimedBooking.dropoff_location}`,
        `• Requested Date & Time: ${pickupFormatted} (Egypt Time)`,
        claimedBooking.driver_note ? `• Reason / Driver Note: ${claimedBooking.driver_note}` : '',
        '',
        `If your schedule is flexible or you would like to arrange an alternative pickup time or vehicle, please message us directly on WhatsApp:`,
        `${waLink}`,
        '',
        `We sincerely apologize for any inconvenience.`,
      ]
        .filter(Boolean)
        .join('\n')

      htmlBody = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1e293b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8fafc;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width:560px;background-color:#ffffff;border-radius:16px;border:1px solid #e2e8f0;overflow:hidden;box-shadow:0 4px 6px -1px rgba(0,0,0,0.05);">
          <!-- Header -->
          <tr>
            <td style="background-color:#0f172a;padding:24px 28px;text-align:center;">
              <h1 style="margin:0;font-size:22px;font-weight:800;color:#ffffff;letter-spacing:0.5px;">SUBMARINA TRIPS</h1>
              <p style="margin:4px 0 0 0;font-size:12px;color:#94a3b8;text-transform:uppercase;letter-spacing:1px;">Private Chauffeur &amp; Tourism Transfers</p>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:28px 24px;">
              <div style="background-color:#fff1f2;border:1px solid #fecdd3;border-radius:12px;padding:14px 16px;margin-bottom:24px;">
                <p style="margin:0;font-size:15px;font-weight:700;color:#9f1239;">Booking Request Update</p>
                <p style="margin:4px 0 0 0;font-size:13px;color:#be123c;">Hello ${escapeHtml(guestFirstName)}, unfortunately our driver is unavailable and cannot accept your booking for the requested schedule.</p>
              </div>

              <h2 style="margin:0 0 14px 0;font-size:14px;text-transform:uppercase;letter-spacing:0.8px;color:#64748b;font-weight:700;">Requested Details</h2>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:13px;line-height:1.6;margin-bottom:24px;">
                <tr>
                  <td style="padding:8px 0;color:#64748b;width:120px;vertical-align:top;">Route:</td>
                  <td style="padding:8px 0;font-weight:700;color:#0f172a;">${escapeHtml(claimedBooking.pickup_location)} &rarr; ${escapeHtml(claimedBooking.dropoff_location)}</td>
                </tr>
                <tr>
                  <td style="padding:8px 0;color:#64748b;vertical-align:top;">Requested Time:</td>
                  <td style="padding:8px 0;color:#0f172a;">${escapeHtml(pickupFormatted)} <span style="font-size:11px;color:#64748b;">(Egypt Time)</span></td>
                </tr>
                ${
                  claimedBooking.driver_note
                    ? `<tr>
                  <td style="padding:8px 0;color:#64748b;vertical-align:top;">Driver Note:</td>
                  <td style="padding:8px 0;color:#0f172a;background-color:#f1f5f9;border-radius:6px;padding:6px 10px;">${escapeHtml(claimedBooking.driver_note)}</td>
                </tr>`
                    : ''
                }
              </table>

              <p style="font-size:13px;color:#475569;line-height:1.6;margin-bottom:20px;">
                If your schedule has flexibility or you would like to arrange an alternative transfer time, please feel free to message our driver directly:
              </p>

              <!-- WhatsApp button -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:16px;">
                <tr>
                  <td align="center">
                    <a href="${waLink}" target="_blank" style="display:inline-block;background-color:#25d366;color:#ffffff;font-size:14px;font-weight:700;text-decoration:none;padding:12px 24px;border-radius:10px;text-align:center;">Contact via WhatsApp for Alternatives</a>
                  </td>
                </tr>
              </table>

              <p style="margin:20px 0 0 0;font-size:12px;color:#94a3b8;text-align:center;">
                We apologize for any inconvenience to your travel plans.
              </p>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="background-color:#f1f5f9;padding:16px 24px;text-align:center;border-top:1px solid #e2e8f0;">
              <p style="margin:0;font-size:11px;color:#94a3b8;">Submarina Trips &bull; Luxor &amp; Egypt Private Transfers</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
    }

    // 9. Send Email via Resend
    let emailSent = false
    const resendApiKey = Deno.env.get('RESEND_API_KEY')?.trim()

    if (!resendApiKey) {
      console.error('[booking-decision-notify] Missing RESEND_API_KEY. Rolling back notification status.')
      await supabaseClient
        .from('bookings')
        .update({
          customer_notified_status: previousStatus,
          customer_notified_at: previousAt,
        })
        .eq('public_token', token)
      return json({ ok: false, error: 'Email service unconfigured' }, 502, request)
    }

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
          to: [guestEmail],
          reply_to: 'submarinatrips@gmail.com',
          subject,
          text: textBody,
          html: htmlBody,
        }),
      })

      if (!emailRes.ok) {
        const errText = await emailRes.text().catch(() => 'unknown error')
        console.error(`[booking-decision-notify] Resend send failed (${emailRes.status}):`, errText)
      } else {
        emailSent = true
      }
    } catch (sendErr) {
      console.error('[booking-decision-notify] Network exception sending email via Resend:', sendErr)
    }

    // 10. Rollback if sending failed
    if (!emailSent) {
      console.warn(`[booking-decision-notify] Email send failed. Rolling back notification claim for token: "${token}"`)
      try {
        await supabaseClient
          .from('bookings')
          .update({
            customer_notified_status: previousStatus,
            customer_notified_at: previousAt,
          })
          .eq('public_token', token)
      } catch (rbErr) {
        console.error('[booking-decision-notify] Rollback claim failed:', rbErr)
      }

      return json({ ok: false, error: 'Email delivery failed' }, 502, request)
    }

    return json({ ok: true }, 200, request)
  } catch (fatalErr: unknown) {
    console.error('[booking-decision-notify] Fatal unhandled exception:', fatalErr)

    // Rollback atomic claim if an unexpected exception occurred after claiming
    if (claimSucceeded && supabaseClient && token) {
      try {
        await supabaseClient
          .from('bookings')
          .update({
            customer_notified_status: previousStatus,
            customer_notified_at: previousAt,
          })
          .eq('public_token', token)
      } catch (rbErr) {
        console.error('[booking-decision-notify] Rollback in outer catch failed:', rbErr)
      }
    }

    return json({ ok: false, error: 'Internal server error' }, 500, request)
  }
})
