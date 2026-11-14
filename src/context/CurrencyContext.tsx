import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  ReactNode,
} from 'react'
import {
  CurrencyCode,
  Rates,
  convert,
  formatPrice,
  getRates,
  readCachedRates,
  readStoredCurrency,
  writeStoredCurrency,
} from '../lib/currency'

interface CurrencyContextValue {
  currency: CurrencyCode
  setCurrency: (currency: CurrencyCode) => void
  /** Display-only estimate, e.g. "about $23" or "1,200 EGP". */
  format: (priceEgp: number | null | undefined) => string
  rates: Rates | null
  ratesUnavailable: boolean
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null)

function detectDefaultCurrency(): CurrencyCode {
  if (typeof navigator !== 'undefined' && navigator.language) {
    return navigator.language.toLowerCase().startsWith('ar') ? 'EGP' : 'USD'
  }
  return 'EGP'
}

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyCode>(
    () => readStoredCurrency() ?? detectDefaultCurrency()
  )
  const [rates, setRates] = useState<Rates | null>(() => readCachedRates())
  const [ratesUnavailable, setRatesUnavailable] = useState(false)

  useEffect(() => {
    let cancelled = false
    getRates().then((loaded) => {
      if (cancelled) return
      setRates(loaded)
      setRatesUnavailable(loaded === null)
    })
    return () => {
      cancelled = true
    }
  }, [])

  const setCurrency = useCallback((next: CurrencyCode) => {
    setCurrencyState(next)
    writeStoredCurrency(next)
  }, [])

  const format = useCallback(
    (priceEgp: number | null | undefined): string => {
      if (priceEgp === null || priceEgp === undefined || Number.isNaN(priceEgp)) {
        return 'Price on request'
      }
      if (currency === 'EGP' || !rates) {
        return formatPrice(priceEgp, 'EGP')
      }
      return `about ${formatPrice(convert(priceEgp, currency, rates), currency)}`
    },
    [currency, rates]
  )

  const value = useMemo<CurrencyContextValue>(
    () => ({ currency, setCurrency, format, rates, ratesUnavailable }),
    [currency, setCurrency, format, rates, ratesUnavailable]
  )

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>
}

export function useCurrency(): CurrencyContextValue {
  const context = useContext(CurrencyContext)
  if (!context) throw new Error('useCurrency must be used within CurrencyProvider')
  return context
}
