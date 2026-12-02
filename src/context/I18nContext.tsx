import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import en from '../i18n/locales/en'
import { importWithRetry } from '../lib/lazyRetry'

export type Language = 'en' | 'fr' | 'de' | 'it' | 'es' | 'zh' | 'ar'

export interface LanguageOption {
  code: Language
  label: string
  flag: string
  country: string
}

export const LANGUAGES: LanguageOption[] = [
  { code: 'en', label: 'English', flag: '🇬🇧', country: 'United Kingdom / International' },
  { code: 'fr', label: 'Français', flag: '🇫🇷', country: 'France' },
  { code: 'de', label: 'Deutsch', flag: '🇩🇪', country: 'Deutschland' },
  { code: 'it', label: 'Italiano', flag: '🇮🇹', country: 'Italia' },
  { code: 'es', label: 'Español', flag: '🇪🇸', country: 'España' },
  { code: 'zh', label: '中文', flag: '🇨🇳', country: 'China' },
  { code: 'ar', label: 'العربية', flag: '🇪🇬', country: 'Egypt' },
]

export interface I18nContextType {
  lang: Language
  setLang: (lang: Language, persist?: boolean) => void
  isRtl: boolean
  t: (key: string) => string
}

const localeLoaders: Record<Language, () => Promise<{ default: Record<string, string> }>> = {
  en: () => Promise.resolve({ default: en }),
  fr: () => import('../i18n/locales/fr'),
  de: () => import('../i18n/locales/de'),
  it: () => import('../i18n/locales/it'),
  es: () => import('../i18n/locales/es'),
  zh: () => import('../i18n/locales/zh'),
  ar: () => import('../i18n/locales/ar'),
}

// In test environment, pre-import for synchronous testing assertions
let testDicts: Record<string, Record<string, string>> = { en }
if (import.meta.env.MODE === 'test') {
  // Use require or synchronous dynamic imports in test
  const fr = await import('../i18n/locales/fr')
  const de = await import('../i18n/locales/de')
  const it = await import('../i18n/locales/it')
  const es = await import('../i18n/locales/es')
  const zh = await import('../i18n/locales/zh')
  const ar = await import('../i18n/locales/ar')
  testDicts = {
    en,
    fr: fr.default,
    de: de.default,
    it: it.default,
    es: es.default,
    zh: zh.default,
    ar: ar.default,
  }
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem('submarina_lang') as Language
      if (saved && ['en', 'fr', 'de', 'it', 'es', 'zh', 'ar'].includes(saved)) {
        return saved
      }
    } catch {}
    return 'en'
  })

  const [loadedDicts, setLoadedDicts] = useState<Record<string, Record<string, string>>>(() => ({
    ...testDicts,
    en,
  }))

  const setLang = (next: Language, persist = false) => {
    setLangState(next)
    if (persist) {
      try {
        localStorage.setItem('submarina_lang', next)
      } catch {}
    }
  }

  const isRtl = lang === 'ar'

  useEffect(() => {
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr'
    document.documentElement.lang = lang
  }, [lang, isRtl])

  useEffect(() => {
    if (loadedDicts[lang]) return
    const loader = localeLoaders[lang]
    if (!loader) return
    let isMounted = true
    importWithRetry(loader)
      .then((mod) => {
        if (isMounted) {
          setLoadedDicts((prev) => ({ ...prev, [lang]: mod.default }))
        }
      })
      .catch(() => {
        // Fallback silently to English dictionary if locale chunk fails after retries
      })
    return () => {
      isMounted = false
    }
  }, [lang, loadedDicts])

  const t = (key: string): string => {
    const langDict = loadedDicts[lang]
    if (langDict && langDict[key]) return langDict[key]
    if (en[key]) return en[key]
    return key
  }

  return (
    <I18nContext.Provider value={{ lang, setLang, isRtl, t }}>
      {children}
    </I18nContext.Provider>
  )
}

export function useI18n() {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n must be used within I18nProvider')
  return ctx
}

export function getLocalizedPath(
  pathname: string,
  newLang: Language,
  search: string = '',
  hash: string = ''
): string {
  const segments = pathname.split('/').filter(Boolean)
  const supportedLangs = ['en', 'fr', 'de', 'it', 'es', 'zh', 'ar']
  if (segments.length > 0 && supportedLangs.includes(segments[0])) {
    segments[0] = newLang
    return `/${segments.join('/')}${search}${hash}`
  }
  if (pathname === '/' || pathname === '') {
    return `/${newLang}${hash}`
  }
  if (!pathname.startsWith('/admin') && !pathname.startsWith('/login') && !pathname.startsWith('/auth')) {
    return `/${newLang}${pathname}${search}${hash}`
  }
  return `${pathname}${search}${hash}`
}

const I18nContext = createContext<I18nContextType | null>(null)
