import { supabase } from './supabase'

export type CurrencyCode = 'EGP' | 'USD' | 'EUR' | 'GBP'

export type ForeignCurrencyCode = Exclude<CurrencyCode, 'EGP'>

export const SUPPORTED_CURRENCIES: readonly CurrencyCode[] = ['EGP', 'USD', 'EUR', 'GBP']

const FOREIGN_CURRENCIES: readonly ForeignCurrencyCode[] = ['USD', 'EUR', 'GBP']

export interface CurrencyMeta {
  code: CurrencyCode
  symbol: string
  flag: string
  name: string
}

export const CURRENCIES: Record<CurrencyCode, CurrencyMeta> = {
  EGP: { code: 'EGP', symbol: 'EGP', flag: '🇪🇬', name: 'Egyptian Pound' },
  USD: { code: 'USD', symbol: '$', flag: '🇺🇸', name: 'US Dollar' },
  EUR: { code: 'EUR', symbol: '€', flag: '🇪🇺', name: 'Euro' },
  GBP: { code: 'GBP', symbol: '£', flag: '🇬🇧', name: 'British Pound' },
}

/** Target-currency units per 1 EGP, as returned by the rates API. */
export type Rates = Record<ForeignCurrencyCode, number>

interface RateCache {
  rates: Rates
  fetchedAt: number
}

interface RatesResponse {
  rates: Rates
  fetchedAt: number
  stale: boolean
}

export const STORAGE_RATES_KEY = 'rates_v1'
export const STORAGE_CURRENCY_KEY = 'currency_v1'
export const STORAGE_RATES_FAILED_AT_KEY = 'rates_failed_at_v1'

const CACHE_TTL_MS = 24 * 60 * 60 * 1000
const FAILURE_COOLDOWN_MS = 60 * 60 * 1000

export function isCurrencyCode(value: unknown): value is CurrencyCode {
  return typeof value === 'string' && (SUPPORTED_CURRENCIES as readonly string[]).includes(value)
}

export function isRates(value: unknown): value is Rates {
  if (!value || typeof value !== 'object') return false
  const record = value as Record<string, unknown>
  return FOREIGN_CURRENCIES.every((code) => {
    const rate = record[code]
    return typeof rate === 'number' && Number.isFinite(rate) && rate > 0
  })
}

function isRateCache(value: unknown): value is RateCache {
  if (!value || typeof value !== 'object') return false
  const record = value as Record<string, unknown>
  return (
    typeof record.fetchedAt === 'number' &&
    Number.isFinite(record.fetchedAt) &&
    isRates(record.rates)
  )
}

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function writeStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    /* storage may be unavailable or full — rates still work in memory */
  }
}

function removeStorage(key: string): void {
  try {
    window.localStorage.removeItem(key)
  } catch {
    /* storage may be unavailable — cooldown just won't persist */
  }
}

export function readStoredCurrency(): CurrencyCode | null {
  const raw = readStorage(STORAGE_CURRENCY_KEY)
  return isCurrencyCode(raw) ? raw : null
}

export function writeStoredCurrency(currency: CurrencyCode): void {
  writeStorage(STORAGE_CURRENCY_KEY, currency)
}

/** Last known rates, regardless of age — lets the UI paint before refreshing. */
export function readCachedRates(): Rates | null {
  return readCache()?.rates ?? null
}

function readCache(): RateCache | null {
  const raw = readStorage(STORAGE_RATES_KEY)
  if (!raw) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    return isRateCache(parsed) ? parsed : null
  } catch {
    return null
  }
}

function readLastFailedAt(): number | null {
  const raw = readStorage(STORAGE_RATES_FAILED_AT_KEY)
  if (!raw) return null
  const failedAt = Number(raw)
  return Number.isFinite(failedAt) ? failedAt : null
}

function writeLastFailedAt(failedAt: number): void {
  writeStorage(STORAGE_RATES_FAILED_AT_KEY, String(failedAt))
}

function clearLastFailedAt(): void {
  removeStorage(STORAGE_RATES_FAILED_AT_KEY)
}

function parseFetchedAt(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null
  }
  if (typeof value === 'string') {
    const parsed = Date.parse(value)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

async function fetchRates(): Promise<RatesResponse | null> {
  try {
    const { data, error } = await supabase.functions.invoke('rates')
    if (error || !data || typeof data !== 'object') return null

    const payload = data as { rates?: unknown; fetchedAt?: unknown; stale?: unknown }
    if (!isRates(payload.rates)) return null

    const stale = payload.stale === true
    return {
      rates: {
        USD: payload.rates.USD,
        EUR: payload.rates.EUR,
        GBP: payload.rates.GBP,
      },
      fetchedAt: parseFetchedAt(payload.fetchedAt) ?? (stale ? 0 : Date.now()),
      stale,
    }
  } catch {
    return null
  }
}

let inFlight: Promise<Rates | null> | null = null

async function loadRates(): Promise<Rates | null> {
  const cached = readCache()
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return cached.rates
  }

  const lastFailedAt = readLastFailedAt()
  if (lastFailedAt !== null && Date.now() - lastFailedAt < FAILURE_COOLDOWN_MS) {
    return cached?.rates ?? null
  }

  const fresh = await fetchRates()
  if (fresh) {
    writeStorage(
      STORAGE_RATES_KEY,
      JSON.stringify({ rates: fresh.rates, fetchedAt: fresh.fetchedAt }),
    )
    if (fresh.stale) {
      writeLastFailedAt(Date.now())
    } else {
      clearLastFailedAt()
    }
    return fresh.rates
  }

  writeLastFailedAt(Date.now())
  // Edge-function/network failure: keep the last known rates, even if stale.
  return cached?.rates ?? null
}

/**
 * Reads rates from a 24h localStorage cache or fetches them once. Concurrent
 * callers share the same in-flight request, so a page load never doubles it.
 * Returns null only when there is no cache and the rates function is unavailable.
 */
export function getRates(): Promise<Rates | null> {
  if (!inFlight) {
    inFlight = loadRates().finally(() => {
      inFlight = null
    })
  }
  return inFlight
}

function locale(): string {
  return typeof navigator !== 'undefined' && navigator.language ? navigator.language : 'en'
}

/** Converts an EGP amount to display units using the supplied rates. */
export function convert(priceEgp: number, currency: CurrencyCode, rates: Rates | null): number {
  if (currency === 'EGP' || !rates) return Math.round(priceEgp)
  const rate = rates[currency]
  return Math.round(priceEgp * rate)
}

/** Locale-aware currency formatting, no decimals for every supported currency. */
export function formatPrice(amount: number, currency: CurrencyCode): string {
  try {
    if (currency === 'EGP') {
      const digits = new Intl.NumberFormat(locale(), {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }).format(amount)
      return `${digits} EGP`
    }
    return new Intl.NumberFormat(locale(), {
      style: 'currency',
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount)
  } catch {
    return `${Math.round(amount)} ${currency}`
  }
}
