import { supabase } from './supabase'

const VISIT_SESSION_KEY = 'submarina_visit_logged'

/**
 * Returns flag emoji and English name for standard country codes.
 */
export function getCountryInfo(code: string | null | undefined): { flag: string; name: string } {
  if (!code) return { flag: '🌍', name: 'Unknown' }
  const c = code.trim().toUpperCase()

  const countryDirectory: Record<string, { flag: string; name: string }> = {
    EG: { flag: '🇪🇬', name: 'Egypt' },
    GB: { flag: '🇬🇧', name: 'United Kingdom' },
    US: { flag: '🇺🇸', name: 'United States' },
    DE: { flag: '🇩🇪', name: 'Germany' },
    FR: { flag: '🇫🇷', name: 'France' },
    IT: { flag: '🇮🇹', name: 'Italy' },
    ES: { flag: '🇪🇸', name: 'Spain' },
    CA: { flag: '🇨🇦', name: 'Canada' },
    AU: { flag: '🇦🇺', name: 'Australia' },
    NL: { flag: '🇳🇱', name: 'Netherlands' },
    CH: { flag: '🇨🇭', name: 'Switzerland' },
    CN: { flag: '🇨🇳', name: 'China' },
    JP: { flag: '🇯🇵', name: 'Japan' },
    RU: { flag: '🇷🇺', name: 'Russia' },
    PL: { flag: '🇵🇱', name: 'Poland' },
    BE: { flag: '🇧🇪', name: 'Belgium' },
    AT: { flag: '🇦🇹', name: 'Austria' },
    SE: { flag: '🇸🇪', name: 'Sweden' },
    NO: { flag: '🇳🇴', name: 'Norway' },
    DK: { flag: '🇩🇰', name: 'Denmark' },
    SA: { flag: '🇸🇦', name: 'Saudi Arabia' },
    AE: { flag: '🇦🇪', name: 'United Arab Emirates' },
    KW: { flag: '🇰🇼', name: 'Kuwait' },
    QA: { flag: '🇶🇦', name: 'Qatar' },
    IN: { flag: '🇮🇳', name: 'India' },
    BR: { flag: '🇧🇷', name: 'Brazil' },
  }

  if (countryDirectory[c]) return countryDirectory[c]

  // Regional indicator symbol conversion for 2-letter uppercase codes
  if (c.length === 2 && /^[A-Z]{2}$/.test(c)) {
    const flag = String.fromCodePoint(...[...c].map((ch) => 127397 + ch.charCodeAt(0)))
    return { flag, name: c }
  }

  return { flag: '🌍', name: c || 'International' }
}

function detectDeviceType(): string {
  if (typeof window === 'undefined') return 'desktop'
  const width = window.innerWidth
  const ua = navigator.userAgent.toLowerCase()

  if (/mobile|android|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(ua) || width < 768) {
    return 'mobile'
  }
  if (width < 1024) {
    return 'tablet'
  }
  return 'desktop'
}

/**
 * Records one site visit per browser session for public pages.
 * Excludes admin/driver portal to avoid skewing traveler visitor statistics.
 */
export async function recordSiteVisit(): Promise<void> {
  if (typeof window === 'undefined') return

  const path = window.location.pathname
  if (path.startsWith('/admin') || path.startsWith('/driver')) {
    return
  }

  try {
    if (sessionStorage.getItem(VISIT_SESSION_KEY)) {
      return
    }
  } catch {
    // sessionStorage disabled or unavailable
  }

  let countryCode = 'XX'

  try {
    const res = await fetch('/api/geo', {
      headers: { Accept: 'application/json' },
    })
    if (res.ok) {
      const data = (await res.json().catch(() => null)) as { country?: string } | null
      if (data?.country && typeof data.country === 'string') {
        countryCode = data.country.trim().toUpperCase()
      }
    }
  } catch {
    // Geo fallback
  }

  const deviceType = detectDeviceType()

  try {
    await supabase.from('site_visits').insert({
      country_code: countryCode,
      page_path: path.slice(0, 200),
      device_type: deviceType,
    })

    try {
      sessionStorage.setItem(VISIT_SESSION_KEY, '1')
    } catch {
      // sessionStorage unavailable
    }
  } catch (err) {
    console.warn('[Analytics] Notice logging visit:', err)
  }
}

const IGNORED_ERROR_PATTERNS = [
  'Script error.',
  'window.ethereum',
  'selectedAddress',
  'ResizeObserver loop',
  'chrome-extension://',
  'moz-extension://',
  'safari-extension://',
  'safari-web-extension://',
]

export function isIgnoredClientError(error: unknown, stack?: string | null): boolean {
  const message = error instanceof Error ? error.message : String(error ?? '')
  const trimmed = message.trim()
  if (!trimmed) return true
  if (trimmed === 'Script error.' && !stack) return true

  const combined = `${trimmed}\n${stack || ''}`
  return IGNORED_ERROR_PATTERNS.some((pattern) => combined.includes(pattern))
}

/**
 * Silently logs frontend errors to client_error_logs table in Supabase.
 */
export async function logClientError(error: unknown, context?: string): Promise<void> {
  if (typeof window === 'undefined') return

  try {
    const message = error instanceof Error ? error.message : String(error)
    const stack = error instanceof Error ? error.stack?.slice(0, 1500) : null

    if (isIgnoredClientError(error, stack)) return

    const pagePath = window.location.pathname.slice(0, 200)
    const userAgent = navigator.userAgent.slice(0, 300)

    await supabase.from('client_error_logs').insert({
      message: `${context ? `[${context}] ` : ''}${message}`.slice(0, 1000),
      stack,
      page_path: pagePath,
      user_agent: userAgent,
    })
  } catch {
    // Do not fail if logging network fails
  }
}
