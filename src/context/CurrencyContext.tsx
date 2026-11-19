import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  ReactNode,
} from 'react'
import {
  CurrencyCode,
  Rates,
  formatPrice,
  DEFAULT_FALLBACK_RATES,
} from '../lib/currency'

interface CurrencyContextValue {
  currency: CurrencyCode
  setCurrency: (currency: CurrencyCode) => void
  format: (amountUsd: number | null | undefined) => string
  rates: Rates | null
  ratesUnavailable: boolean
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null)

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyCode>('USD')

  const setCurrency = useCallback((next: CurrencyCode) => {
    setCurrencyState(next)
  }, [])

  const format = useCallback(
    (amountUsd: number | null | undefined): string => {
      if (amountUsd === null || amountUsd === undefined || Number.isNaN(amountUsd)) {
        return '$0'
      }
      return formatPrice(amountUsd, 'USD')
    },
    []
  )

  const value = useMemo<CurrencyContextValue>(
    () => ({
      currency,
      setCurrency,
      format,
      rates: DEFAULT_FALLBACK_RATES,
      ratesUnavailable: false,
    }),
    [currency, setCurrency, format]
  )

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>
}

export function useCurrency(): CurrencyContextValue {
  const context = useContext(CurrencyContext)
  if (!context) throw new Error('useCurrency must be used within CurrencyProvider')
  return context
}
