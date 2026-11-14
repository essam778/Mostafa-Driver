import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const API_BASE = 'https://v6.exchangerate-api.com/v6'
const CACHE_MAX_AGE_MS = 24 * 60 * 60 * 1000
const SITE_ORIGIN = Deno.env.get('SITE_ORIGIN') || null

if (!SITE_ORIGIN) {
  console.warn('[rates] SITE_ORIGIN is not configured; refusing cross-origin requests.')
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

type Rates = {
  USD: number
  EUR: number
  GBP: number
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      'Content-Type': 'application/json',
      'Cache-Control': 'public, max-age=3600',
    },
  })
}

function isRates(value: unknown): value is Rates {
  if (!value || typeof value !== 'object') return false
  const rates = value as Record<string, unknown>
  return ['USD', 'EUR', 'GBP'].every((code) => {
    const rate = rates[code]
    return typeof rate === 'number' && Number.isFinite(rate) && rate > 0
  })
}

function parsePayload(payload: unknown): Rates | null {
  if (!payload || typeof payload !== 'object') return null
  const record = payload as Record<string, unknown>
  const source = record.conversion_rates ?? record.rates
  if (!isRates(source)) return null
  return { USD: source.USD, EUR: source.EUR, GBP: source.GBP }
}

Deno.serve(async (request) => {
  if (!SITE_ORIGIN) {
    const origin = request.headers.get('Origin')
    if (request.method === 'OPTIONS' || (origin && origin !== 'null')) {
      console.warn('[rates] Blocked cross-origin request because SITE_ORIGIN is not configured.')
      return new Response(JSON.stringify({ error: 'Cross-origin requests are disabled.' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      })
    }
  }

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS })
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !serviceRoleKey) {
    return json({ error: 'Rates unavailable' }, 503)
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const { data: cached } = await supabase
    .from('fx_rates')
    .select('rates, fetched_at')
    .eq('id', 1)
    .maybeSingle()

  const cachedRates = cached && isRates(cached.rates) ? cached.rates : null
  const cachedFetchedAt =
    typeof cached?.fetched_at === 'string' ? Date.parse(cached.fetched_at) : Number.NaN

  if (
    cachedRates &&
    typeof cached?.fetched_at === 'string' &&
    Number.isFinite(cachedFetchedAt) &&
    Date.now() - cachedFetchedAt < CACHE_MAX_AGE_MS
  ) {
    return json({ rates: cachedRates, fetchedAt: cached.fetched_at, stale: false })
  }

  const apiKey = Deno.env.get('EXCHANGE_RATE_API_KEY')
  if (apiKey) {
    try {
      const response = await fetch(`${API_BASE}/${apiKey}/latest/EGP`, {
        headers: { Accept: 'application/json' },
      })

      if (response.ok) {
        const payload: unknown = await response.json()
        const record =
          payload && typeof payload === 'object'
            ? (payload as Record<string, unknown>)
            : null
        const rates = parsePayload(payload)

        if (record?.result === 'success' && rates) {
          const fetchedAt = new Date().toISOString()
          await supabase
            .from('fx_rates')
            .upsert({ id: 1, rates, fetched_at: fetchedAt }, { onConflict: 'id' })
          return json({ rates, fetchedAt, stale: false })
        }
      }
    } catch {}
  }

  if (cachedRates) {
    return json({
      rates: cachedRates,
      fetchedAt: typeof cached?.fetched_at === 'string' ? cached.fetched_at : null,
      stale: true,
    })
  }

  return json({ error: 'Rates unavailable' }, 503)
})
