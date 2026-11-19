// Single standard currency for Submarina Trips: US Dollar ($ USD)
export type CurrencyCode = 'USD'

export const SUPPORTED_CURRENCIES: readonly CurrencyCode[] = ['USD']

export interface CurrencyMeta {
  code: CurrencyCode
  symbol: string
  flag: string
  name: string
}

export const CURRENCIES: Record<CurrencyCode, CurrencyMeta> = {
  USD: { code: 'USD', symbol: '$', flag: '🇺🇸', name: 'US Dollar' },
}

export type Rates = Record<string, number>

export const DEFAULT_FALLBACK_RATES: Rates = {
  USD: 1,
  EUR: 1,
  GBP: 1,
  EGP: 1,
}

export function convert(amount: number, _targetCurrency?: string, _rates?: Rates): number {
  return amount
}

export function formatPriceSync(
  amountUsd: number,
  _currency: CurrencyCode | string = 'USD',
  _rates?: Rates
): string {
  if (amountUsd === null || amountUsd === undefined || isNaN(amountUsd)) {
    return '$0'
  }
  const clean = Math.round(Number(amountUsd))
  return `$${clean.toLocaleString('en-US')}`
}

export function formatPrice(
  amountUsd: number,
  currency: CurrencyCode | string = 'USD',
  rates?: Rates
): string {
  return formatPriceSync(amountUsd, currency, rates)
}

export function readStoredCurrency(): CurrencyCode {
  return 'USD'
}

export function writeStoredCurrency(_currency: string): void {
  // USD is the only active currency
}
