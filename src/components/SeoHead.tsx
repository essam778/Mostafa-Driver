import { useEffect } from 'react'
import { Language, LANGUAGES } from '../context/I18nContext'

export interface SeoHeadProps {
  title: string
  description: string
  lang: Language
  path?: string // e.g. "" for home, "trips/luxor-aswan" for excursion
  imageUrl?: string
  jsonLd?: Record<string, any> | Array<Record<string, any>>
}

const BASE_DOMAIN = 'https://www.submarinatrips.com'

const OG_LOCALES: Record<Language, string> = {
  en: 'en_US',
  de: 'de_DE',
  fr: 'fr_FR',
  zh: 'zh_CN',
  it: 'it_IT',
  es: 'es_ES',
  ar: 'ar_EG',
}

export default function SeoHead({
  title,
  description,
  lang,
  path = '',
  imageUrl = 'https://www.submarinatrips.com/og-image.jpg',
  jsonLd,
}: SeoHeadProps) {
  useEffect(() => {
    // 1. Update HTML document attributes (lang and text direction)
    const isRtl = lang === 'ar'
    document.documentElement.lang = lang
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr'

    // 2. Update Document Title
    document.title = title

    // Helper to set or update meta tag by name or property
    const setMetaTag = (attribute: 'name' | 'property', attrValue: string, content: string) => {
      let tag = document.querySelector(`meta[${attribute}="${attrValue}"]`) as HTMLMetaElement | null
      if (!tag) {
        tag = document.createElement('meta')
        tag.setAttribute(attribute, attrValue)
        document.head.appendChild(tag)
      }
      tag.setAttribute('content', content)
    }

    // 3. Standard Description Meta Tag
    setMetaTag('name', 'description', description)

    // 4. OpenGraph Social & WhatsApp Sharing Meta Tags
    const sanitizedPath = (path || '').replace(/[\])}\s]+$/, '')
    const cleanPath = sanitizedPath ? (sanitizedPath.startsWith('/') ? sanitizedPath : `/${sanitizedPath}`) : ''
    const canonicalUrl = `${BASE_DOMAIN}/${lang}${cleanPath}`
    const ogLocale = OG_LOCALES[lang] || 'en_US'

    // Guarantee absolute URL for social crawlers (WhatsApp, Facebook, Twitter)
    const rawImage = imageUrl || 'https://www.submarinatrips.com/og-image.jpg'
    const normalizedImage = rawImage.replace('https://submarinatrips.com', BASE_DOMAIN)
    const absoluteImageUrl = normalizedImage.startsWith('http://') || normalizedImage.startsWith('https://')
      ? normalizedImage
      : `${BASE_DOMAIN}${normalizedImage.startsWith('/') ? normalizedImage : `/${normalizedImage}`}`

    setMetaTag('property', 'og:title', title)
    setMetaTag('property', 'og:description', description)
    setMetaTag('property', 'og:url', canonicalUrl)
    setMetaTag('property', 'og:type', 'website')
    setMetaTag('property', 'og:image', absoluteImageUrl)
    setMetaTag('property', 'og:image:secure_url', absoluteImageUrl)
    setMetaTag('property', 'og:image:type', 'image/jpeg')
    setMetaTag('property', 'og:image:width', '1200')
    setMetaTag('property', 'og:image:height', '630')
    setMetaTag('property', 'og:image:alt', title)
    setMetaTag('property', 'og:site_name', 'Submarina Trips')
    setMetaTag('property', 'og:locale', ogLocale)

    // Twitter Card Tags
    setMetaTag('name', 'twitter:card', 'summary_large_image')
    setMetaTag('name', 'twitter:title', title)
    setMetaTag('name', 'twitter:description', description)
    setMetaTag('name', 'twitter:image', absoluteImageUrl)

    // 5. Canonical Tag
    let canonicalLink = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null
    if (!canonicalLink) {
      canonicalLink = document.createElement('link')
      canonicalLink.setAttribute('rel', 'canonical')
      document.head.appendChild(canonicalLink)
    }
    canonicalLink.setAttribute('href', canonicalUrl)

    // 6. Hreflang Tags for all 7 languages + x-default
    // Remove any previously inserted hreflang tags to prevent duplicate/stale tags
    document.querySelectorAll('link[rel="alternate"][hreflang]').forEach((el) => el.remove())

    // Insert localized alternate link for each supported language
    LANGUAGES.forEach((l) => {
      const link = document.createElement('link')
      link.setAttribute('rel', 'alternate')
      link.setAttribute('hreflang', l.code)
      link.setAttribute('href', `${BASE_DOMAIN}/${l.code}${cleanPath}`)
      document.head.appendChild(link)
    })

    // Insert x-default (English fallback)
    const xDefault = document.createElement('link')
    xDefault.setAttribute('rel', 'alternate')
    xDefault.setAttribute('hreflang', 'x-default')
    xDefault.setAttribute('href', `${BASE_DOMAIN}/en${cleanPath}`)
    document.head.appendChild(xDefault)

    // 7. Structured JSON-LD Data for Google Search Rich Snippets
    const existingLd = document.getElementById('submarina-json-ld')
    if (existingLd) existingLd.remove()

    if (jsonLd) {
      const script = document.createElement('script')
      script.id = 'submarina-json-ld'
      script.type = 'application/ld+json'
      script.text = JSON.stringify(jsonLd)
      document.head.appendChild(script)
    }
  }, [title, description, lang, path, imageUrl, jsonLd])

  return null
}
