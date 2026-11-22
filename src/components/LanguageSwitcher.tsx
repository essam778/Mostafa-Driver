import { useState, useRef, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useI18n, LANGUAGES, Language, getLocalizedPath } from '../context/I18nContext'
import { ChevronDown, Globe } from 'lucide-react'
import { FlagIcon } from './FlagIcon'

export default function LanguageSwitcher({ className = '' }: { className?: string }) {
  const { lang, setLang } = useI18n()
  const [open, setOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const location = useLocation()

  const currentOption = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0]

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [open])

  const handleSelectLanguage = (newCode: Language) => {
    setLang(newCode, true)
    setOpen(false)
    const targetUrl = getLocalizedPath(location.pathname, newCode, location.search, location.hash)
    navigate(targetUrl, { replace: true })
  }

  return (
    <div className={`relative inline-block text-left ${className}`} ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-ink/15 bg-white/95 px-3.5 py-2 text-xs font-bold text-ink shadow-sm transition-all hover:bg-sand/80 focus:outline-none focus:ring-2 focus:ring-nile"
        aria-expanded={open}
        aria-haspopup="true"
        aria-label="Change Language"
        title="Change Language / Changer de langue / Sprache wählen / 语言选择"
      >
        <FlagIcon code={currentOption.code} className="w-4 h-3 rounded-[2px]" />
        <span className="font-bold tracking-tight text-ink">{currentOption.label}</span>
        <ChevronDown className={`h-3 w-3 text-muted transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute right-0 rtl:right-auto rtl:left-0 z-50 mt-2 w-48 origin-top-right rounded-2xl bg-white p-1.5 shadow-2xl ring-1 ring-black/10 focus:outline-none border border-ink/10 animate-in fade-in zoom-in-95 duration-150">
          <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-muted border-b border-ink/5 flex items-center gap-1.5">
            <Globe className="h-3 w-3 text-nile" />
            <span>Select Language</span>
          </div>
          <div className="py-1">
            {LANGUAGES.map((item) => {
              const active = item.code === lang
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => handleSelectLanguage(item.code)}
                  className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition-all ${
                    active
                      ? 'bg-nile/10 text-nile font-bold shadow-sm'
                      : 'text-ink hover:bg-sand/60'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <FlagIcon code={item.code} className="w-4 h-3 rounded-[2px]" />
                    <span>{item.label}</span>
                  </div>
                  {active && <span className="h-1.5 w-1.5 rounded-full bg-nile" />}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
