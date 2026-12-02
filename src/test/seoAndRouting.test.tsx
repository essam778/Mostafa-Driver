import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import { TRIP_SEO_DATA, getTripSeoContent } from '../data/tripSeoData'
import { STATIC_TRIPS } from '../data/trips'
import { LANGUAGES, I18nProvider } from '../context/I18nContext'
import SeoHead from '../components/SeoHead'
import Footer from '../components/Footer'

describe('SEO & Dedicated Trip Landing Pages', () => {
  it('covers target search queries for international tourists', () => {
    // 1. Private transfer Luxor to Aswan
    const luxorAswan = TRIP_SEO_DATA['luxor-aswan']
    expect(luxorAswan).toBeDefined()
    expect(luxorAswan.en.searchKeyword).toBe('Private transfer Luxor to Aswan')
    expect(luxorAswan.en.metaTitle).toContain('Private Transfer Luxor to Aswan')
    expect(luxorAswan.de.metaTitle).toContain('Luxor nach Assuan')

    // 2. Hurghada to Luxor private car day trip
    const hurghadaDayTrip = TRIP_SEO_DATA['hurghada-luxor-day-trip']
    expect(hurghadaDayTrip).toBeDefined()
    expect(hurghadaDayTrip.en.searchKeyword).toBe('Hurghada to Luxor private car day trip')
    expect(hurghadaDayTrip.en.metaTitle).toContain('Hurghada to Luxor')

    // 3. Luxor airport pickup
    const luxorAirport = TRIP_SEO_DATA['luxor-airport']
    expect(luxorAirport).toBeDefined()
    expect(luxorAirport.en.searchKeyword).toBe('Luxor airport pickup')
    expect(luxorAirport.en.metaTitle).toContain('Luxor Airport')
  })

  it('provides complete SEO content and FAQs for all supported languages', () => {
    const supportedLangs = LANGUAGES.map((l) => l.code)

    STATIC_TRIPS.forEach((trip) => {
      supportedLangs.forEach((langCode) => {
        const seo = getTripSeoContent(trip.slug, langCode)
        expect(seo.metaTitle.length).toBeGreaterThan(10)
        expect(seo.metaDesc.length).toBeGreaterThan(20)
        expect(seo.h1Title.length).toBeGreaterThan(5)
        expect(seo.itinerary.length).toBeGreaterThanOrEqual(2)
        expect(seo.faqs.length).toBeGreaterThanOrEqual(1)
      })
    })
  })

  it('defines 7 supported international languages', () => {
    expect(LANGUAGES.length).toBe(7)
    const codes = LANGUAGES.map((l) => l.code)
    expect(codes).toContain('en')
    expect(codes).toContain('de')
    expect(codes).toContain('fr')
    expect(codes).toContain('zh')
    expect(codes).toContain('it')
    expect(codes).toContain('es')
    expect(codes).toContain('ar')
  })

  it('updates document.documentElement.lang, dir, and OpenGraph meta tags via SeoHead', () => {
    // Test Arabic (RTL)
    render(
      <SeoHead
        title="توصيل خاص من الأقصر إلى أسوان"
        description="احجز توصيل خاص بين الأقصر وأسوان"
        lang="ar"
        path="trips/luxor-aswan"
        imageUrl="https://www.submarinatrips.com/og-test.jpg"
      />
    )

    expect(document.documentElement.lang).toBe('ar')
    expect(document.documentElement.dir).toBe('rtl')
    expect(document.title).toBe('توصيل خاص من الأقصر إلى أسوان')

    const ogTitle = document.querySelector('meta[property="og:title"]')?.getAttribute('content')
    const ogDesc = document.querySelector('meta[property="og:description"]')?.getAttribute('content')
    const ogUrl = document.querySelector('meta[property="og:url"]')?.getAttribute('content')
    const ogImage = document.querySelector('meta[property="og:image"]')?.getAttribute('content')

    expect(ogTitle).toBe('توصيل خاص من الأقصر إلى أسوان')
    expect(ogDesc).toBe('احجز توصيل خاص بين الأقصر وأسوان')
    expect(ogUrl).toBe('https://www.submarinatrips.com/ar/trips/luxor-aswan')
    expect(ogImage).toBe('https://www.submarinatrips.com/og-test.jpg')

    // Test German (LTR) and relative path conversion to absolute URL
    render(
      <SeoHead
        title="Privater Transfer Luxor nach Assuan"
        description="Buchen Sie einen privaten Transfer"
        lang="de"
        path="trips/luxor-aswan"
        imageUrl="/Link_logo.jpeg"
      />
    )

    expect(document.documentElement.lang).toBe('de')
    expect(document.documentElement.dir).toBe('ltr')
    expect(document.title).toBe('Privater Transfer Luxor nach Assuan')
    expect(document.querySelector('meta[property="og:image"]')?.getAttribute('content')).toBe('https://www.submarinatrips.com/Link_logo.jpeg')

    // Test default fallback og-image and 1200x630 dimensions
    render(
      <SeoHead
        title="Submarina Trips"
        description="Private transfers in Egypt"
        lang="en"
      />
    )

    expect(document.querySelector('meta[property="og:image"]')?.getAttribute('content')).toBe('https://www.submarinatrips.com/og-image.jpg')
    expect(document.querySelector('meta[property="og:image:width"]')?.getAttribute('content')).toBe('1200')
    expect(document.querySelector('meta[property="og:image:height"]')?.getAttribute('content')).toBe('630')
  })

  it('verifies 98 URLs: 7 homepages + 91 excursion pages across all 7 languages', () => {
    const langs = ['en', 'de', 'fr', 'zh', 'it', 'es', 'ar']
    const expectedHomeUrls = langs.map((l) => `https://www.submarinatrips.com/${l}`)
    const expectedTripUrls = STATIC_TRIPS.flatMap((t) => langs.map((l) => `https://www.submarinatrips.com/${l}/trips/${t.slug}`))

    expect(expectedHomeUrls.length).toBe(7)
    expect(expectedTripUrls.length).toBe(91)
    expect(expectedHomeUrls.length + expectedTripUrls.length).toBe(98)
  })

  it('renders localized developer credit link in Footer', () => {
    render(
      <BrowserRouter>
        <I18nProvider>
          <Footer />
        </I18nProvider>
      </BrowserRouter>
    )

    expect(screen.getByText('Design by')).toBeInTheDocument()
    const creditLink = screen.getByRole('link', { name: 'Essam Hisham' })
    expect(creditLink).toBeInTheDocument()
    expect(creditLink).toHaveAttribute('href', 'https://essam-hisham.vercel.app/')
    expect(creditLink).toHaveAttribute('target', '_blank')
    expect(creditLink).toHaveAttribute('rel', 'noopener noreferrer')

    const privacyLink = screen.getByRole('link', { name: /privacy/i })
    expect(privacyLink).toHaveAttribute('href', '/en/privacy')
    const termsLink = screen.getByRole('link', { name: /terms/i })
    expect(termsLink).toHaveAttribute('href', '/en/terms')
  })
})
