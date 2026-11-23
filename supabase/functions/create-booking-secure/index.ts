// @ts-nocheck
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

declare const Deno: {
  env: {
    get: (key: string) => string | undefined
  }
  serve: (handler: (request: Request) => Promise<Response> | Response) => void
}

declare const EdgeRuntime: {
  waitUntil: (promise: Promise<unknown>) => void
} | undefined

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

  const allowedOrigin = isAllowed ? origin : 'https://submarinatrips.com'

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
    'Access-Control-Allow-Origin': 'https://submarinatrips.com',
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

function mapDbErrorToCode(errorMessage: string): string {
  const msg = (errorMessage || '').toLowerCase()
  if (msg.includes('in the past')) return 'past_time'
  if (msg.includes('12 months')) return 'time_too_far'
  if (msg.includes('too many requests')) return 'rate_limit'
  if (msg.includes('not available')) return 'unavailable'
  if (msg.includes('passengers')) return 'invalid_passengers'
  if (msg.includes('bags')) return 'invalid_bags'
  if (msg.includes('name')) return 'invalid_name'
  if (msg.includes('phone')) return 'invalid_phone'
  if (msg.includes('email')) return 'invalid_email'
  if (msg.includes('pickup') || msg.includes('dropoff')) return 'invalid_location'
  if (msg.includes('vehicle') || msg.includes('trip type')) return 'invalid_trip'
  return 'booking_failed'
}

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: getCorsHeaders(request) })
  }

  if (request.method !== 'POST') {
    return json({ ok: false, error: 'method_not_allowed' }, 405, request)
  }

  try {
    const body = await request.json().catch(() => null)
    if (!body || typeof body !== 'object') {
      return json({ ok: false, error: 'invalid_json' }, 400, request)
    }

    const {
      p_destination,
      p_pickup,
      p_dropoff,
      p_pickup_at,
      p_passengers,
      p_bags,
      p_name,
      p_phone,
      p_email,
      p_notes,
      p_vehicle_type,
      p_trip_type,
      turnstileToken,
    } = body

    if (!turnstileToken || typeof turnstileToken !== 'string') {
      return json({ ok: false, error: 'turnstile_missing' }, 400, request)
    }

    // Turnstile Secret Verification
    const turnstileSecret = Deno.env.get('TURNSTILE_SECRET_KEY')
    if (!turnstileSecret) {
      console.error('[create-booking-secure] TURNSTILE_SECRET_KEY is not set')
      return json({ ok: false, error: 'turnstile_config_error' }, 500, request)
    }

    // Remote IP from first value of x-forwarded-for header
    const xff = request.headers.get('x-forwarded-for') || ''
    const clientIp = xff.split(',')[0].trim() || request.headers.get('cf-connecting-ip') || undefined

    const verifyParams = new URLSearchParams()
    verifyParams.append('secret', turnstileSecret)
    verifyParams.append('response', turnstileToken.trim())
    if (clientIp) {
      verifyParams.append('remoteip', clientIp)
    }

    const verifyRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: verifyParams.toString(),
    })

    if (!verifyRes.ok) {
      console.warn('[create-booking-secure] Turnstile verify HTTP status:', verifyRes.status)
      return json({ ok: false, error: 'turnstile_verification_failed' }, 403, request)
    }

    const verifyData = await verifyRes.json()
    if (!verifyData.success) {
      console.warn('[create-booking-secure] Turnstile challenge failed:', verifyData['error-codes'])
      return json({ ok: false, error: 'turnstile_verification_failed' }, 403, request)
    }

    // Initialize Supabase Service-Role client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')

    if (!supabaseUrl || !serviceRoleKey) {
      console.error('[create-booking-secure] Missing Supabase backend configuration')
      return json({ ok: false, error: 'server_configuration_error' }, 500, request)
    }

    const serviceClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    })

    // Resolve User ID if Authorization Bearer JWT is passed
    let resolvedUserId: string | null = null
    const authHeader = request.headers.get('Authorization')
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const jwtToken = authHeader.replace(/^Bearer\s+/i, '').trim()
      if (jwtToken && jwtToken !== anonKey) {
        try {
          const { data: authUser, error: authErr } = await serviceClient.auth.getUser(jwtToken)
          if (!authErr && authUser?.user?.id) {
            resolvedUserId = authUser.user.id
          }
        } catch (jwtErr) {
          console.warn('[create-booking-secure] Auth token resolve notice:', jwtErr)
        }
      }
    }

    // Invoke create_booking_secure RPC with service-role privileges
    const { data: token, error: rpcError } = await serviceClient.rpc('create_booking_secure', {
      p_destination: p_destination || null,
      p_pickup: typeof p_pickup === 'string' ? p_pickup.trim() : '',
      p_dropoff: typeof p_dropoff === 'string' ? p_dropoff.trim() : '',
      p_pickup_at: p_pickup_at,
      p_passengers: Number(p_passengers) || 1,
      p_bags: Number(p_bags) || 0,
      p_name: typeof p_name === 'string' ? p_name.trim() : '',
      p_phone: typeof p_phone === 'string' ? p_phone.trim() : '',
      p_email: typeof p_email === 'string' && p_email.trim() ? p_email.trim() : null,
      p_notes: typeof p_notes === 'string' && p_notes.trim() ? p_notes.trim() : null,
      p_vehicle_type: p_vehicle_type || null,
      p_trip_type: p_trip_type || null,
      p_user_id: resolvedUserId,
    })

    if (rpcError) {
      console.warn('[create-booking-secure] DB RPC error:', rpcError.message)
      const mappedCode = mapDbErrorToCode(rpcError.message)
      return json({ ok: false, error: mappedCode }, 400, request)
    }

    // Trigger booking-notify directly on the server so driver notifications
    // do not depend on client browser remaining open or bypassing ad-blockers.
    // booking-notify preserves atomic notified_at IS NULL claim to guarantee idempotency.
    if (token) {
      const notifyPromise = fetch(`${supabaseUrl}/functions/v1/booking-notify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${serviceRoleKey}`,
        },
        body: JSON.stringify({ token }),
      }).catch((notifyErr) => {
        console.warn('[create-booking-secure] Server-side notify error:', notifyErr)
      })

      if (typeof EdgeRuntime !== 'undefined' && typeof EdgeRuntime?.waitUntil === 'function') {
        EdgeRuntime.waitUntil(notifyPromise)
      } else {
        await Promise.race([
          notifyPromise,
          new Promise((resolve) => setTimeout(resolve, 1500)),
        ])
      }
    }

    return json({ ok: true, token }, 200, request)
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err)
    console.error('[create-booking-secure] Unhandled exception:', errorMsg)
    return json({ ok: false, error: 'booking_failed' }, 500, request)
  }
})
