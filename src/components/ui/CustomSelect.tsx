import {
  useState,
  useRef,
  useEffect,
  useId,
  KeyboardEvent as ReactKeyboardEvent,
  ReactNode,
} from 'react'
import { ChevronDown, Check } from 'lucide-react'

export interface SelectOption<T extends string | number = string> {
  value: T
  label: string
  icon?: ReactNode
  badge?: string
}

export interface CustomSelectProps<T extends string | number = string> {
  value: T
  onChange: (value: T) => void
  options: readonly SelectOption<T>[] | SelectOption<T>[]
  placeholder?: string
  label?: string
  disabled?: boolean
  className?: string
  buttonClassName?: string
  menuClassName?: string
  id?: string
  ariaLabel?: string
}

export default function CustomSelect<T extends string | number = string>({
  value,
  onChange,
  options,
  placeholder = 'Select an option',
  label,
  disabled = false,
  className = '',
  buttonClassName = '',
  menuClassName = '',
  id,
  ariaLabel,
}: CustomSelectProps<T>) {
  const [isOpen, setIsOpen] = useState(false)
  const [highlightedIndex, setHighlightedIndex] = useState(-1)
  const containerRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const listboxRef = useRef<HTMLUListElement>(null)
  const generatedId = useId()
  const selectId = id || generatedId

  const selectedOption = options.find((opt) => opt.value === value)

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  // Scroll highlighted item into view
  useEffect(() => {
    if (isOpen && highlightedIndex >= 0 && listboxRef.current) {
      const items = listboxRef.current.querySelectorAll('[role="option"]')
      const target = items[highlightedIndex] as HTMLElement | undefined
      if (target) {
        target.scrollIntoView({ block: 'nearest' })
      }
    }
  }, [highlightedIndex, isOpen])

  function toggleOpen() {
    if (disabled) return
    if (!isOpen) {
      const currentIndex = options.findIndex((opt) => opt.value === value)
      setHighlightedIndex(currentIndex >= 0 ? currentIndex : 0)
      setIsOpen(true)
    } else {
      setIsOpen(false)
    }
  }

  function handleSelect(val: T) {
    onChange(val)
    setIsOpen(false)
    buttonRef.current?.focus()
  }

  function handleKeyDown(e: ReactKeyboardEvent) {
    if (disabled) return

    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        toggleOpen()
      }
      return
    }

    switch (e.key) {
      case 'Escape':
        e.preventDefault()
        setIsOpen(false)
        buttonRef.current?.focus()
        break
      case 'ArrowDown':
        e.preventDefault()
        setHighlightedIndex((prev) => (prev < options.length - 1 ? prev + 1 : 0))
        break
      case 'ArrowUp':
        e.preventDefault()
        setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : options.length - 1))
        break
      case 'Enter':
      case ' ':
        e.preventDefault()
        if (highlightedIndex >= 0 && highlightedIndex < options.length) {
          handleSelect(options[highlightedIndex].value)
        }
        break
      case 'Tab':
        setIsOpen(false)
        break
    }
  }

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      {label && (
        <label
          htmlFor={selectId}
          className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5"
        >
          {label}
        </label>
      )}

      <button
        ref={buttonRef}
        id={selectId}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={ariaLabel || label}
        onClick={toggleOpen}
        onKeyDown={handleKeyDown}
        className={`w-full min-h-[44px] flex items-center justify-between gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 shadow-xs transition-all hover:border-nile/50 hover:bg-slate-50/50 focus:border-nile focus:outline-none focus:ring-2 focus:ring-nile/20 disabled:cursor-not-allowed disabled:opacity-50 text-left rtl:text-right ${buttonClassName}`}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1 truncate">
          {selectedOption?.icon && (
            <span className="shrink-0 text-nile">{selectedOption.icon}</span>
          )}
          <span className="truncate">
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          {selectedOption?.badge && (
            <span className="ml-auto shrink-0 rounded-full bg-sand/80 px-2 py-0.5 text-[10px] font-bold text-nile">
              {selectedOption.badge}
            </span>
          )}
        </div>

        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-nile' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <ul
          ref={listboxRef}
          role="listbox"
          tabIndex={-1}
          aria-activedescendant={
            highlightedIndex >= 0 ? `${selectId}-opt-${highlightedIndex}` : undefined
          }
          className={`absolute left-0 right-0 z-50 mt-1.5 max-h-60 w-full overflow-y-auto rounded-2xl border border-ink/10 bg-white py-1.5 shadow-xl shadow-ink/5 backdrop-blur-md animate-in fade-in zoom-in-95 duration-150 focus:outline-none ${menuClassName}`}
        >
          {options.map((opt, idx) => {
            const isSelected = opt.value === value
            const isHighlighted = idx === highlightedIndex

            return (
              <li
                key={String(opt.value)}
                id={`${selectId}-opt-${idx}`}
                role="option"
                aria-selected={isSelected}
                onClick={() => handleSelect(opt.value)}
                onMouseEnter={() => setHighlightedIndex(idx)}
                className={`relative flex min-h-[40px] cursor-pointer items-center justify-between gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors ${
                  isSelected
                    ? 'bg-nile/10 font-bold text-nile'
                    : isHighlighted
                    ? 'bg-slate-100 text-slate-900'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0 flex-1 truncate">
                  {opt.icon && (
                    <span
                      className={`shrink-0 ${
                        isSelected ? 'text-nile' : 'text-slate-500'
                      }`}
                    >
                      {opt.icon}
                    </span>
                  )}
                  <span className="truncate">{opt.label}</span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {opt.badge && (
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                      {opt.badge}
                    </span>
                  )}
                  {isSelected && (
                    <Check className="h-4 w-4 text-nile shrink-0" aria-hidden="true" />
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
