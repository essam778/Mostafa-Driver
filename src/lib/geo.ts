import { Language } from '../context/I18nContext'

/**
 * Country to Language Map according to Submarina Trips Geo-Routing specs:
 * - FR, BE, MC -> fr
 * - DE, AT, CH -> de
 * - IT -> it
 * - ES, MX, AR, CO -> es
 * - CN, TW, HK, SG -> zh
 * - EG, SA, AE, KW, QA, JO -> ar
 * - All other countries -> fallback to navigator.language, then en.
 */
export const COUNTRY_TO_LANG: Record<string, Language> = {
  // French
  FR: 'fr',
  BE: 'fr',
  MC: 'fr',

  // German
  DE: 'de',
  AT: 'de',
  CH: 'de',

  // Italian
  IT: 'it',

  // Spanish
  ES: 'es',
  MX: 'es',
  AR: 'es',
  CO: 'es',

  // Chinese
  CN: 'zh',
  TW: 'zh',
  HK: 'zh',
  SG: 'zh',

  // Arabic
  EG: 'ar',
  SA: 'ar',
  AE: 'ar',
  KW: 'ar',
  QA: 'ar',
  JO: 'ar',
}

/**
 * Maps a 2-letter ISO country code to one of our 7 supported languages.
 * Returns null if the country is not mapped to a specific language.
 */
export function mapCountryToLanguage(countryCode: string | null | undefined): Language | null {
  if (!countryCode) return null
  const code = countryCode.trim().toUpperCase()
  return COUNTRY_TO_LANG[code] || null
}

/**
 * Returns a supported language based on the browser's navigator.language,
 * or falls back to 'en'.
 */
export function getBrowserLanguage(): Language {
  if (typeof navigator === 'undefined' || !navigator.language) {
    return 'en'
  }

  const navLang = navigator.language.toLowerCase()
  if (navLang.startsWith('fr')) return 'fr'
  if (navLang.startsWith('de')) return 'de'
  if (navLang.startsWith('it')) return 'it'
  if (navLang.startsWith('es')) return 'es'
  if (navLang.startsWith('zh')) return 'zh'
  if (navLang.startsWith('ar')) return 'ar'

  return 'en'
}

/**
 * Automatically detects the visitor's language:
 * 1. Calls /api/geo to get country from Vercel's x-vercel-ip-country header
 * 2. Maps the country code to our 7 languages
 * 3. If unmapped or fetch fails, falls back to navigator.language, then 'en'.
 */
export async function detectGeoLanguage(signal?: AbortSignal): Promise<Language> {
  try {
    const res = await fetch('/api/geo', {
      signal,
      headers: { Accept: 'application/json' },
    })

    if (res.ok) {
      const data = (await res.json().catch(() => null)) as { country?: string } | null
      const mapped = mapCountryToLanguage(data?.country)
      if (mapped) {
        return mapped
      }
    }
  } catch {
    // Network error, aborted, or timeout
  }

  return getBrowserLanguage()
}
