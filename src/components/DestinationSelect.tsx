import {
  useEffect,
  useId,
  useRef,
  useState,
  KeyboardEvent as ReactKeyboardEvent,
} from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Car, Check, ChevronDown, X } from 'lucide-react'
import { Destination } from '../lib/supabase'
import { useCurrency } from '../context/CurrencyContext'
import { useI18n } from '../context/I18nContext'

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number]

const DEST_NAMES_AR: Record<string, { name: string; desc: string }> = {
  custom: {
    name: 'مشوار مخصص، أي مكان في مصر',
    desc: 'سيحدد الكابتن مصطفى السعر مباشرة',
  },
  'valley-of-the-kings': {
    name: 'البر الغربي: وادي الملوك وحتشبسوت',
    desc: 'يوم كامل براحتك في مقابر الفراعنة',
  },
  'aswan-edfu-kom-ombo': {
    name: 'من الأقصر إلى أسوان (إدفو وكوم أمبو)',
    desc: 'طريق سياحي ساحر مع زيارة المعابد',
  },
  hurghada: {
    name: 'من الأقصر إلى الغردقة والجونة',
    desc: 'طريق صحراوي سريع ومريح للبحر الأحمر',
  },
  'karnak-luxor-temple': {
    name: 'البر الشرقي: معبدي الكرنك والأقصر',
    desc: 'جولة بهو الأعمدة وكورنيش النيل بالغروب',
  },
  'cairo-long-distance': {
    name: 'من الأقصر إلى القاهرة وأهرامات الجيزة',
    desc: 'سفر مباشر وسريع بسيارة مكيفة',
  },
  'dendera-abydos': {
    name: 'رحلة معبدي دندرة (حتحور) وأبيدوس',
    desc: 'سقف دندرة الفلكي ومعبد سيتي الأول',
  },
  'airport-transfer': {
    name: 'توصيل واستقبال مطار الأقصر الدولي',
    desc: 'استقبال بلافتة باسمك ومتابعة الطيران',
  },
}

const CUSTOM_OPTION: Destination = {
  id: '',
  slug: 'custom',
  name: 'Custom trip, any place in Egypt',
  description: 'Mostafa will quote the price',
  image_url: null,
  est_price_egp: null,
}

interface DestinationSelectProps {
  destinations: Destination[]
  value: string
  onChange: (id: string) => void
}

export default function DestinationSelect({ destinations, value, onChange }: DestinationSelectProps) {
  const { format, currency, rates } = useCurrency()
  const { isRtl } = useI18n()
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const [isDesktop, setIsDesktop] = useState(
    typeof window !== 'undefined' && window.matchMedia('(min-width: 768px)').matches
  )
  const reduceMotion = useReducedMotion()
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const optionRefs = useRef<(HTMLDivElement | null)[]>([])
  const baseId = useId()

  const options: Destination[] = [CUSTOM_OPTION, ...destinations]
  const selected = options.find((o) => o.id === value) ?? CUSTOM_OPTION

  const getDisplayName = (d: Destination) =>
    isRtl ? (DEST_NAMES_AR[d.slug]?.name || (d.id === '' ? DEST_NAMES_AR.custom.name : d.name)) : d.name

  const getDisplayDesc = (d: Destination) =>
    isRtl ? (DEST_NAMES_AR[d.slug]?.desc || (d.id === '' ? DEST_NAMES_AR.custom.desc : d.description)) : d.description

  // Responsive mode: bottom sheet under 768px, popover above
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)')
    const handle = (e: MediaQueryListEvent) => setIsDesktop(e.matches)
    setIsDesktop(mq.matches)
    mq.addEventListener('change', handle)
    return () => mq.removeEventListener('change', handle)
  }, [])

  function openMenu() {
    const idx = options.findIndex((o) => o.id === value)
    setActiveIndex(idx >= 0 ? idx : 0)
    setOpen(true)
  }

  function select(id: string) {
    onChange(id)
    setOpen(false)
  }

  // Focus, keyboard trap, escape, and focus restore
  useEffect(() => {
    if (!open) return
    const raf = requestAnimationFrame(() => listRef.current?.focus())

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault()
        setOpen(false)
        return
      }
      if (e.key !== 'Tab') return
      const panel = panelRef.current
      if (!panel) return
      const focusables = Array.from(
        panel.querySelectorAll<HTMLElement>('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])')
      ).filter((el) => el.offsetParent !== null)
      if (focusables.length === 0) return
      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      const active = document.activeElement as HTMLElement | null
      if (e.shiftKey && active === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && active === last) {
        e.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('keydown', onKeyDown)
      buttonRef.current?.focus()
    }
  }, [open])

  // Close when clicking/tapping outside on desktop
  useEffect(() => {
    if (!open || !isDesktop) return
    function onPointerDown(e: MouseEvent) {
      const target = e.target as Node
      if (panelRef.current?.contains(target) || buttonRef.current?.contains(target)) return
      setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [open, isDesktop])

  // Lock page scroll while the mobile sheet is open
  useEffect(() => {
    if (!open || isDesktop) return
    const original = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = original
    }
  }, [open, isDesktop])

  // Keep the keyboard-active option visible
  useEffect(() => {
    if (!open) return
    optionRefs.current[activeIndex]?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex, open])

  function onListKeyDown(e: ReactKeyboardEvent<HTMLDivElement>) {
    const last = options.length - 1
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        setActiveIndex((i) => Math.min(last, i + 1))
        break
      case 'ArrowUp':
        e.preventDefault()
        setActiveIndex((i) => Math.max(0, i - 1))
        break
      case 'Home':
        e.preventDefault()
        setActiveIndex(0)
        break
      case 'End':
        e.preventDefault()
        setActiveIndex(last)
        break
      case 'Enter':
      case ' ':
        e.preventDefault()
        select(options[activeIndex].id)
        break
      default:
        break
    }
  }

  const renderOptions = (listClass: string) => (
    <div
      id={`${baseId}-list`}
      ref={listRef}
      role="listbox"
      aria-label="Choose your trip"
      aria-activedescendant={`${baseId}-opt-${activeIndex}`}
      tabIndex={0}
      onKeyDown={onListKeyDown}
      className={`overscroll-contain focus:outline-none ${listClass}`}
    >
      {options.map((o, i) => {
        const isSelected = o.id === value
        const isActive = i === activeIndex
        const hasPrice = typeof o.est_price_egp === 'number' && o.est_price_egp > 0
        return (
          <div
            key={o.id || 'custom'}
            ref={(el) => {
              optionRefs.current[i] = el
            }}
            id={`${baseId}-opt-${i}`}
            role="option"
            aria-selected={isSelected}
            onMouseEnter={() => setActiveIndex(i)}
            onClick={() => select(o.id)}
            className={`flex min-h-[56px] w-full cursor-pointer items-center gap-3 px-4 py-3 text-left transition-colors ${
              isSelected ? 'bg-sand' : isActive ? 'bg-sand/60' : 'bg-transparent'
            }`}
          >
            <div className="relative h-10 w-10 shrink-0">
              <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-ink/10">
                {o.image_url ? (
                  <img
                    src={o.image_url}
                    alt=""
                    className="h-full w-full object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <Car className="h-5 w-5 text-muted" />
                )}
              </div>
              {isSelected && (
                <span className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-nile text-white ring-2 ring-white">
                  <Check className="h-3 w-3" />
                </span>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="break-words text-base font-bold leading-snug text-ink line-clamp-2">
                {getDisplayName(o)}
              </div>
              {getDisplayDesc(o) && (
                <div className="mt-0.5 break-words text-base leading-snug text-muted line-clamp-2">
                  {getDisplayDesc(o)}
                </div>
              )}
            </div>

            {hasPrice && (
              <div className="shrink-0 whitespace-nowrap text-base font-bold tabular-nums text-ink">
                {isRtl ? `من ${format(o.est_price_egp)}` : `from ${format(o.est_price_egp)}`}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )

  return (
    <div className="relative w-full min-w-0 max-w-full">
      <input type="hidden" name="destination" value={value} />

      <button
        type="button"
        ref={buttonRef}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            openMenu()
          }
        }}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${baseId}-list`}
        className="field box-border flex w-full min-w-0 max-w-full items-center justify-between gap-3 overflow-hidden text-left rtl:text-right"
      >
        <span className="min-w-0 flex-1 truncate text-base font-semibold text-ink">{getDisplayName(selected)}</span>
        <ChevronDown
          className={`h-5 w-5 shrink-0 text-nile transition-transform duration-300 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Desktop popover */}
      <AnimatePresence>
        {open && isDesktop && (
          <motion.div
            key="popover"
            ref={panelRef}
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: reduceMotion ? 0 : 0.18, ease: EASE }}
            className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-ink/10 px-4 py-3">
              <span className="text-base font-bold text-ink">Choose your trip</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-muted transition-colors hover:bg-sand hover:text-ink"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderOptions('max-h-80 overflow-y-auto')}
            {currency !== 'EGP' && rates && (
              <div className="border-t border-ink/10 px-4 py-2">
                <p className="text-xs text-muted">
                  Rates update daily. You pay Mostafa in cash in EGP at drop-off.
                </p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile backdrop */}
      <AnimatePresence>
        {open && !isDesktop && (
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.2 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-[59] bg-black/50"
          />
        )}
      </AnimatePresence>

      {/* Mobile bottom sheet */}
      <AnimatePresence>
        {open && !isDesktop && (
          <motion.div
            key="sheet"
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label="Choose your trip"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ duration: reduceMotion ? 0 : 0.25, ease: EASE }}
            style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
            className="fixed inset-x-0 bottom-0 z-[60] flex max-h-[80dvh] flex-col rounded-t-[20px] bg-white shadow-2xl"
          >
            <div className="flex justify-center pt-3">
              <span className="h-1.5 w-10 rounded-full bg-ink/20" />
            </div>

            <div className="flex items-center justify-between px-4 pb-2 pt-1">
              <span className="text-lg font-black text-ink">Choose your trip</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-2 text-muted transition-colors hover:bg-sand hover:text-ink"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex min-h-0 flex-1 flex-col pb-2">
              {renderOptions('min-h-0 flex-1 overflow-y-auto')}
            </div>
            {currency !== 'EGP' && rates && (
              <div className="border-t border-ink/10 px-4 py-2">
                <p className="text-xs text-muted">
                  Rates update daily. You pay Mostafa in cash in EGP at drop-off.
                </p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
