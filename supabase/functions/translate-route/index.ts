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

function makeLangSchema() {
  return {
    type: 'object',
    properties: {
      name: { type: 'string' },
      description: { type: 'string' },
      badge: { type: 'string' },
      duration: { type: 'string' },
      distance: { type: 'string' },
      pickup: { type: 'string' },
      dropoff: { type: 'string' },
    },
    required: ['name', 'description'],
  }
}

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    ar: makeLangSchema(),
    de: makeLangSchema(),
    es: makeLangSchema(),
    fr: makeLangSchema(),
    it: makeLangSchema(),
    zh: makeLangSchema(),
  },
  required: ['ar', 'de', 'es', 'fr', 'it', 'zh'],
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: getCorsHeaders(req) })
  }

  if (req.method !== 'POST') {
    return json({ ok: false, error: 'method_not_allowed' }, 405, req)
  }

  // 1. Auth check: Must be authenticated driver
  const authHeader = req.headers.get('Authorization') || req.headers.get('authorization')
  if (!authHeader || !authHeader.toLowerCase().startsWith('bearer ')) {
    return json({ ok: false, error: 'unauthorized' }, 401, req)
  }

  const token = authHeader.replace(/^bearer\s+/i, '').trim()
  const supabaseUrl = Deno.env.get('SUPABASE_URL') || ''
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''

  if (!supabaseUrl || !supabaseServiceKey) {
    return json({ ok: false, error: 'server_misconfigured' }, 500, req)
  }

  const supabase = createClient(supabaseUrl, supabaseServiceKey)

  const { data: userData, error: userError } = await supabase.auth.getUser(token)
  if (userError || !userData?.user) {
    return json({ ok: false, error: 'unauthorized' }, 401, req)
  }

  // Verify driver admin privileges
  const { data: adminRecord, error: adminError } = await supabase
    .from('driver_admins')
    .select('user_id')
    .eq('user_id', userData.user.id)
    .maybeSingle()

  if (adminError || !adminRecord) {
    return json({ ok: false, error: 'forbidden' }, 403, req)
  }

  // 2. Validate input payload
  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') {
    return json({ ok: false, error: 'invalid_payload' }, 400, req)
  }

  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const description = typeof body.description === 'string' ? body.description.trim() : ''
  const badge = typeof body.badge === 'string' ? body.badge.trim() : ''
  const duration = typeof body.duration === 'string' ? body.duration.trim() : ''
  const distance = typeof body.distance === 'string' ? body.distance.trim() : ''
  const pickup = typeof body.pickup === 'string' ? body.pickup.trim() : ''
  const dropoff = typeof body.dropoff === 'string' ? body.dropoff.trim() : ''

  if (!name) {
    return json({ ok: false, error: 'missing_name' }, 400, req)
  }

  const totalLength =
    name.length +
    description.length +
    badge.length +
    duration.length +
    distance.length +
    pickup.length +
    dropoff.length

  if (totalLength > 3000) {
    return json({ ok: false, error: 'payload_too_large' }, 400, req)
  }

  // 3. Check Gemini API Key
  const geminiApiKey = Deno.env.get('GEMINI_API_KEY')?.trim()
  if (!geminiApiKey) {
    return json({ ok: false, error: 'ai_translation_unavailable' }, 503, req)
  }

  const model = Deno.env.get('GEMINI_MODEL')?.trim() || 'gemini-2.5-flash'

  const userPrompt = `Translate the following Luxor & Egypt private tour route into the 6 requested languages (ar, de, es, fr, it, zh). Keep pickup/dropoff clear and natural for tourists:
Route Name: ${name}
Description: ${description || 'Private transfer / excursion with licensed chauffeur.'}
Badge: ${badge}
Duration: ${duration}
Distance: ${distance}
Pickup: ${pickup}
Dropoff: ${dropoff}`

  const geminiPayload = {
    system_instruction: {
      parts: [
        {
          text: 'You are a professional Egyptian tourism copywriter. Translate route details for private chauffeured tours into: ar (Egyptian Arabic/Modern Standard), de (German), es (Spanish), fr (French), it (Italian), zh (Simplified Chinese). Keep pickup/dropoff clear. Output strictly valid JSON matching the requested schema.',
        },
      ],
    },
    contents: [
      {
        parts: [{ text: userPrompt }],
      },
    ],
    generationConfig: {
      response_mime_type: 'application/json',
      response_schema: RESPONSE_SCHEMA,
    },
  }

  // 4. Send request to Gemini API with 20s timeout
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 20000)

  try {
    // Note: Do not pass ?key= in the URL. AQ.Ab8... keys require the x-goog-api-key header.
    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`
    const geminiRes = await fetch(geminiUrl, {
      method: 'POST',
      headers: {
        'x-goog-api-key': geminiApiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(geminiPayload),
      signal: controller.signal,
    })
    clearTimeout(timeoutId)

    if (!geminiRes.ok) {
      // Security: log only the numeric upstream HTTP status code (never the key or response body)
      console.error(`[translate-route] Gemini API returned upstream HTTP status: ${geminiRes.status}`)
      return json({ ok: false, error: 'translation_service_error' }, 502, req)
    }

    const geminiData = await geminiRes.json()
    const rawText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text
    if (!rawText) {
      return json({ ok: false, error: 'empty_translation_response' }, 502, req)
    }

    const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim()
    const parsed = JSON.parse(cleaned)

    const requiredLangs = ['ar', 'de', 'es', 'fr', 'it', 'zh']
    for (const l of requiredLangs) {
      if (!parsed[l] || typeof parsed[l] !== 'object') {
        return json({ ok: false, error: 'malformed_translation_output' }, 502, req)
      }
    }

    return json({ ok: true, translations: parsed }, 200, req)
  } catch (err: any) {
    clearTimeout(timeoutId)
    if (err?.name === 'AbortError') {
      return json({ ok: false, error: 'translation_timeout' }, 504, req)
    }
    console.error('[translate-route] Internal error during translation request')
    return json({ ok: false, error: 'internal_error' }, 500, req)
  }
})
