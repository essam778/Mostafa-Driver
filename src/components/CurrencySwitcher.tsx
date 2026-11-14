import { useRef, KeyboardEvent } from 'react'
import { useCurrency } from '../context/CurrencyContext'
import { CURRENCIES, SUPPORTED_CURRENCIES, CurrencyCode } from '../lib/currency'

export default function CurrencySwitcher({
  className = '',
  compact = false,
}: {
  className?: string
  compact?: boolean
}) {
  const { currency, setCurrency, rates, ratesUnavailable } = useCurrency()
  const buttonRefs = useRef<Partial<Record<CurrencyCode, HTMLButtonElement | null>>>({})
  const activeIndex = SUPPORTED_CURRENCIES.indexOf(currency)
  const showRatesWarning = currency !== 'EGP' && !rates && ratesUnavailable

  function selectAt(index: number) {
    const total = SUPPORTED_CURRENCIES.length
    const nextIndex = ((index % total) + total) % total
    const next = SUPPORTED_CURRENCIES[nextIndex]
    setCurrency(next)
    buttonRefs.current[next]?.focus()
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        event.preventDefault()
        selectAt(activeIndex + 1)
        break
      case 'ArrowLeft':
      case 'ArrowUp':
        event.preventDefault()
        selectAt(activeIndex - 1)
        break
      case 'Home':
        event.preventDefault()
        selectAt(0)
        break
      case 'End':
        event.preventDefault()
        selectAt(SUPPORTED_CURRENCIES.length - 1)
        break
      default:
        break
    }
  }

  return (
    <div className="inline-flex flex-wrap items-center gap-2">
      <div
        role="radiogroup"
        aria-label="Display currency"
        onKeyDown={onKeyDown}
        className={`inline-flex items-center rounded-full border border-[#0b1f4d]/15 bg-white/90 shadow-sm ${
          compact ? 'gap-0.5 p-0.5' : 'gap-1 p-1'
        } ${className}`}
      >
        {SUPPORTED_CURRENCIES.map((code) => {
          const meta = CURRENCIES[code]
          const active = currency === code
          return (
            <button
              key={code}
              ref={(element) => {
                buttonRefs.current[code] = element
              }}
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={`${meta.name} (${code})`}
              tabIndex={active ? 0 : -1}
              onClick={() => setCurrency(code)}
              className={`flex items-center justify-center rounded-full font-bold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b1f4d] focus-visible:ring-offset-2 focus-visible:ring-offset-paper ${
                compact
                  ? 'min-h-7 min-w-0 gap-0 px-1.5 text-[9px]'
                  : 'min-h-[44px] min-w-[44px] gap-1 px-2.5 text-sm'
              } ${
                active
                  ? 'bg-[#0b1f4d] text-white shadow-[0_3px_8px_rgba(11,31,77,0.22)]'
                  : 'text-ink/70 hover:bg-[#0b1f4d]/[0.07] hover:text-[#0b1f4d]'
              }`}
            >
              {!compact && (
                <span aria-hidden className="text-base leading-none">
                  {meta.flag}
                </span>
              )}
              <span className="tracking-wide">{code}</span>
            </button>
          )
        })}
      </div>

      {showRatesWarning && !compact && (
        <span role="status" className="text-sm text-muted">
          Rates unavailable, showing EGP
        </span>
      )}
    </div>
  )
}
