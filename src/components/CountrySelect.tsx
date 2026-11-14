import {
  KeyboardEvent as ReactKeyboardEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import { Check, ChevronDown } from 'lucide-react'

export const COUNTRIES = [
  { name: 'United Kingdom', flag: '🇬🇧' },
  { name: 'United States', flag: '🇺🇸' },
  { name: 'Germany', flag: '🇩🇪' },
  { name: 'France', flag: '🇫🇷' },
  { name: 'Italy', flag: '🇮🇹' },
  { name: 'Spain', flag: '🇪🇸' },
  { name: 'Australia', flag: '🇦🇺' },
  { name: 'Canada', flag: '🇨🇦' },
  { name: 'Netherlands', flag: '🇳🇱' },
  { name: 'Switzerland', flag: '🇨🇭' },
  { name: 'Japan', flag: '🇯🇵' },
  { name: 'Egypt', flag: '🇪🇬' },
  { name: 'Other', flag: '🌍' },
] as const

interface CountrySelectProps {
  value: string
  onChange: (name: string) => void
}

export default function CountrySelect({ value, onChange }: CountrySelectProps) {
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([])
  const baseId = useId()

  const selected = COUNTRIES.find((country) => country.name === value) ?? COUNTRIES[0]

  function openMenu() {
    const index = COUNTRIES.findIndex((country) => country.name === value)
    setActiveIndex(index >= 0 ? index : 0)
    setOpen(true)
  }

  function closeMenu() {
    setOpen(false)
    buttonRef.current?.focus()
  }

  function select(name: string) {
    onChange(name)
    setOpen(false)
    buttonRef.current?.focus()
  }

  useEffect(() => {
    if (!open) return
    const raf = requestAnimationFrame(() => optionRefs.current[activeIndex]?.focus())

    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }

    document.addEventListener('mousedown', onPointerDown)
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('mousedown', onPointerDown)
    }
  }, [open, activeIndex])

  function onListKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const last = COUNTRIES.length - 1
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        setActiveIndex((index) => Math.min(last, index + 1))
        break
      case 'ArrowUp':
        event.preventDefault()
        setActiveIndex((index) => Math.max(0, index - 1))
        break
      case 'Home':
        event.preventDefault()
        setActiveIndex(0)
        break
      case 'End':
        event.preventDefault()
        setActiveIndex(last)
        break
      case 'Enter':
      case ' ':
        event.preventDefault()
        select(COUNTRIES[activeIndex].name)
        break
      case 'Escape':
        event.preventDefault()
        closeMenu()
        break
      default:
        break
    }
  }

  return (
    <div ref={rootRef} className="relative">
      <input type="hidden" name="country" value={value} />
      <button
        ref={buttonRef}
        type="button"
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            openMenu()
          }
        }}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${baseId}-list`}
        className="field flex items-center justify-between gap-3 text-left"
      >
        <span className="flex min-w-0 items-center gap-2">
          <span aria-hidden className="text-lg leading-none">
            {selected.flag}
          </span>
          <span className="truncate text-sm font-semibold text-ink">{selected.name}</span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-nile transition-transform duration-300 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          id={`${baseId}-list`}
          role="listbox"
          aria-label="Your country"
          tabIndex={-1}
          onKeyDown={onListKeyDown}
          className="mt-2 max-h-60 overflow-y-auto overscroll-contain rounded-2xl border border-ink/10 bg-white p-1.5 shadow-xl focus:outline-none"
        >
          {COUNTRIES.map((country, index) => {
            const active = country.name === value
            const focused = index === activeIndex
            return (
              <button
                key={country.name}
                ref={(element) => {
                  optionRefs.current[index] = element
                }}
                type="button"
                role="option"
                aria-selected={active}
                tabIndex={-1}
                onFocus={() => setActiveIndex(index)}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => select(country.name)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                  active
                    ? 'bg-sand text-ink'
                    : focused
                    ? 'bg-sand/60 text-ink'
                    : 'text-ink/75 hover:bg-sand/60 hover:text-ink'
                }`}
              >
                <span aria-hidden className="text-lg leading-none">
                  {country.flag}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm font-semibold">
                  {country.name}
                </span>
                {active && <Check className="h-4 w-4 shrink-0 text-nile" />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
