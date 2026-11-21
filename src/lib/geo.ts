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
  // English explicitly mapped
  US: 'en',
  GB: 'en',
  CA: 'en',
  AU: 'en',
  NZ: 'en',
  IE: 'en',
  ZA: 'en',

  // French
  FR: 'fr',
  BE: 'fr',
  MC: 'fr',
  LU: 'fr',

  // German
  DE: 'de',
  AT: 'de',
  CH: 'de',
  LI: 'de',

  // Italian
  IT: 'it',
  SM: 'it',
  VA: 'it',

  // Spanish
  ES: 'es',
  MX: 'es',
  AR: 'es',
  CO: 'es',
  CL: 'es',
  PE: 'es',
  VE: 'es',
  EC: 'es',
  GT: 'es',
  CU: 'es',
  BO: 'es',
  DO: 'es',
  HN: 'es',
  PY: 'es',
  SV: 'es',
  NI: 'es',
  CR: 'es',
  PA: 'es',
  UY: 'es',

  // Chinese
  CN: 'zh',
  TW: 'zh',
  HK: 'zh',
  MO: 'zh',
  SG: 'zh',

  // Arabic
  EG: 'ar',
  SA: 'ar',
  AE: 'ar',
  KW: 'ar',
  QA: 'ar',
  JO: 'ar',
  OM: 'ar',
  BH: 'ar',
  LB: 'ar',
  IQ: 'ar',
  LY: 'ar',
  SD: 'ar',
  MA: 'ar',
  DZ: 'ar',
  TN: 'ar',
  YE: 'ar',
  SY: 'ar',
  PS: 'ar',
}

/**
 * Maps a 2-letter ISO country code to one of our 7 supported languages:
 * - Arabic countries -> ar
 * - French countries -> fr
 * - German countries -> de
 * - Italian countries -> it
 * - Spanish countries -> es
 * - Chinese countries -> zh
 * - All other countries in the world (US, GB, CA, and any country outside the 6 groups) -> en
 * Returns null ONLY when countryCode is missing or empty.
 */
export function mapCountryToLanguage(countryCode: string | null | undefined): Language | null {
  if (!countryCode) return null
  const code = countryCode.trim().toUpperCase()
  if (!code) return null
  return COUNTRY_TO_LANG[code] || 'en'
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
