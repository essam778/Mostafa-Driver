import { useI18n } from '../context/I18nContext'
import { Languages } from 'lucide-react'

export default function LanguageSwitcher({ className = '' }: { className?: string }) {
  const { lang, setLang } = useI18n()

  return (
    <button
      type="button"
      onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
      className={`inline-flex items-center gap-1.5 rounded-full border border-ink/15 bg-white/90 px-2.5 py-1 text-xs font-bold text-ink shadow-sm transition-all hover:bg-sand focus:outline-none focus:ring-2 focus:ring-nile ${className}`}
      title={lang === 'en' ? 'التحويل إلى اللغة العربية' : 'Switch to English'}
      aria-label={lang === 'en' ? 'Switch to Arabic' : 'Switch to English'}
    >
      <Languages className="h-3.5 w-3.5 text-nile" />
      <span className="font-bold">{lang === 'en' ? 'عربي' : 'EN'}</span>
    </button>
  )
}
