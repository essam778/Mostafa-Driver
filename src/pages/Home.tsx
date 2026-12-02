import { Suspense, useEffect, useRef, useState, useMemo } from 'react'
import type { ReactNode } from 'react'
import { HelpCircle, ChevronDown } from 'lucide-react'
import type { DriverProfile } from '../lib/types'
import { fetchDriverProfile } from '../lib/publicApi'
import WhatsAppButton from '../components/WhatsAppButton'
import HeroSection from '../components/HeroSection'
import { useI18n } from '../context/I18nContext'
import { APP_CONFIG } from '../lib/config'
import SeoHead from '../components/SeoHead'
import { lazyWithRetry } from '../lib/lazyRetry'

// Lazy-loaded sections with network retry & stale-chunk recovery
const FleetSection = lazyWithRetry(() => import('../components/FleetSection'))
const TouristsSection = lazyWithRetry(() => import('../components/TouristsSection'))
const ReviewsSection = lazyWithRetry(() => import('../components/ReviewsSection'))
const TripsSection = lazyWithRetry(() => import('../components/TripsSection'))
const Footer = lazyWithRetry(() => import('../components/Footer'))

function SectionSkeleton({ minHeight = 'min-h-[400px]' }: { minHeight?: string }) {
  return (
    <div className={`py-16 px-4 animate-pulse ${minHeight} [contain-intrinsic-size:auto_400px]`}>
      <div className="mx-auto max-w-[1280px] space-y-4">
        <div className="h-4 w-32 bg-sand rounded" />
        <div className="h-8 w-64 bg-sand rounded" />
        <div className="h-40 bg-sand/60 rounded-3xl" />
      </div>
    </div>
  )
}

function isSearchCrawler(): boolean {
  if (typeof navigator === 'undefined') return false
  return /googlebot|bingbot|yandex|baiduspider|duckduckbot|slurp|applebot|facebookexternalhit|whatsapp|twitterbot/i.test(
    navigator.userAgent
  )
}

function DeferredSection({
  children,
  id,
  className = '',
  rootMargin = '200px 0px',
  fallback,
}: {
  children: ReactNode
  id?: string
  className?: string
  rootMargin?: string
  fallback: ReactNode
}) {
  const markerRef = useRef<HTMLDivElement>(null)
  const [isNearViewport, setIsNearViewport] = useState(() => isSearchCrawler())

  useEffect(() => {
    if (isNearViewport) return
    const marker = markerRef.current
    if (!marker) return
    if (!('IntersectionObserver' in window)) {
      setIsNearViewport(true)
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsNearViewport(true)
          observer.disconnect()
        }
      },
      { rootMargin },
    )
    observer.observe(marker)
    return () => observer.disconnect()
  }, [isNearViewport, rootMargin])

  return (
    <div ref={markerRef} id={id} className={className}>
      {isNearViewport ? children : fallback}
    </div>
  )
}

export default function Home() {
  const { t, lang } = useI18n()
  const [driverProfile, setDriverProfile] = useState<DriverProfile | null>(null)

  const homeJsonLd = useMemo(() => ({
    '@context': 'https://schema.org',
    '@type': 'TravelAgency',
    name: 'Submarina Trips',
    url: 'https://www.submarinatrips.com',
    logo: 'https://www.submarinatrips.com/logo-512.png',
    image: 'https://images.unsplash.com/photo-1539650116574-8efeb43e2750?auto=format&fit=crop&w=1200&q=80',
    description: t('hero.sub'),
    telephone: APP_CONFIG.driverPhoneFormatted,
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Luxor',
      addressCountry: 'EG',
    },
    priceRange: '$$',
    sameAs: [
      'https://www.instagram.com/submarine.tours?bqrl=MXR0YW9hejhwcHkxdg==',
      'https://www.tiktok.com/@submarine.tours',
    ],
  }), [t])

  useEffect(() => {
    fetchDriverProfile().then((data) => {
      if (data) setDriverProfile(data)
    })
  }, [])

  return (
    <main className="min-h-screen bg-paper text-ink overflow-x-hidden">
      {/* Dynamic SEO Head with canonical, hreflang tags for all 7 languages & JSON-LD */}
      <SeoHead
        title="Submarina Trips · Private Egypt Chauffeur Transfers & Excursions"
        description={t('hero.sub')}
        lang={lang}
        path=""
        jsonLd={homeJsonLd}
      />

      {/* Hero Section with 5-Photo Animated Slideshow and Lighter Glass Effect */}
      <HeroSection />

      {/* Trips Section: Intercity, Airport, Over-Day Tours & Excursions */}
      <DeferredSection
        rootMargin="60px 0px"
        fallback={<div aria-hidden="true" className="min-h-[420px] bg-paper sm:min-h-[560px]" />}
      >
        <Suspense fallback={<SectionSkeleton />}>
          <TripsSection />
        </Suspense>
      </DeferredSection>

      {/* 1. Our Modern Fleet (Cars Section) */}
      <DeferredSection id="fleet" rootMargin="100px 0px" fallback={<SectionSkeleton />}>
        <Suspense fallback={<SectionSkeleton />}>
          <FleetSection phone={driverProfile?.phone} />
        </Suspense>
      </DeferredSection>

      {/* 2. Happy Travelers (Tourists Section) */}
      <DeferredSection id="experience" rootMargin="100px 0px" fallback={<SectionSkeleton />}>
        <Suspense fallback={<SectionSkeleton />}>
          <TouristsSection phone={driverProfile?.phone} />
        </Suspense>
      </DeferredSection>

      {/* Reviews Section */}
      <DeferredSection id="reviews" rootMargin="100px 0px" fallback={<SectionSkeleton />}>
        <Suspense fallback={<SectionSkeleton />}>
          <ReviewsSection />
        </Suspense>
      </DeferredSection>

      {/* FAQ Section */}
      <section className="py-10 sm:py-20 px-4 sm:px-6 bg-paper border-t border-ink/10">
        <div className="mx-auto max-w-3xl">
          <div className="text-center mb-6 sm:mb-10">
            <p className="label text-nile">{t('faq.label')}</p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-black text-ink">{t('faq.heading')}</h2>
          </div>

          <div className="space-y-3">
            <details className="group rounded-2xl bg-sand/40 border border-ink/10 p-4 transition-all open:bg-white open:shadow-sm">
              <summary className="flex cursor-pointer items-center justify-between font-bold text-sm sm:text-base text-ink list-none">
                <span className="flex items-center gap-2">
                  <HelpCircle className="h-4 w-4 text-nile shrink-0" />
                  {t('faq.q1')}
                </span>
                <ChevronDown className="h-4 w-4 text-muted transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-2 text-xs sm:text-sm text-muted leading-relaxed pl-6 rtl:pr-6 rtl:pl-0">
                {t('faq.a1')}
              </p>
            </details>

            <details className="group rounded-2xl bg-sand/40 border border-ink/10 p-4 transition-all open:bg-white open:shadow-sm">
              <summary className="flex cursor-pointer items-center justify-between font-bold text-sm sm:text-base text-ink list-none">
                <span className="flex items-center gap-2">
                  <HelpCircle className="h-4 w-4 text-nile shrink-0" />
                  {t('faq.q2')}
                </span>
                <ChevronDown className="h-4 w-4 text-muted transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-2 text-xs sm:text-sm text-muted leading-relaxed pl-6 rtl:pr-6 rtl:pl-0">
                {t('faq.a2')}
              </p>
            </details>

            <details className="group rounded-2xl bg-sand/40 border border-ink/10 p-4 transition-all open:bg-white open:shadow-sm">
              <summary className="flex cursor-pointer items-center justify-between font-bold text-sm sm:text-base text-ink list-none">
                <span className="flex items-center gap-2">
                  <HelpCircle className="h-4 w-4 text-nile shrink-0" />
                  {t('faq.q3')}
                </span>
                <ChevronDown className="h-4 w-4 text-muted transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-2 text-xs sm:text-sm text-muted leading-relaxed pl-6 rtl:pr-6 rtl:pl-0">
                {t('faq.a3')}
              </p>
            </details>

            <details className="group rounded-2xl bg-sand/40 border border-ink/10 p-4 transition-all open:bg-white open:shadow-sm">
              <summary className="flex cursor-pointer items-center justify-between font-bold text-sm sm:text-base text-ink list-none">
                <span className="flex items-center gap-2">
                  <HelpCircle className="h-4 w-4 text-nile shrink-0" />
                  {t('faq.q4')}
                </span>
                <ChevronDown className="h-4 w-4 text-muted transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-2 text-xs sm:text-sm text-muted leading-relaxed pl-6 rtl:pr-6 rtl:pl-0">
                {t('faq.a4')}
              </p>
            </details>
          </div>
        </div>
      </section>

      {/* Footer */}
      <DeferredSection
        rootMargin="200px 0px"
        fallback={<div aria-hidden="true" className="min-h-[480px] bg-ink [contain-intrinsic-size:auto_480px]" />}
      >
        <Suspense fallback={<div aria-hidden="true" className="min-h-[480px] bg-ink" />}>
          <Footer phone={driverProfile?.phone} />
        </Suspense>
      </DeferredSection>

      {/* Floating WhatsApp Button */}
      <WhatsAppButton phone={driverProfile?.phone} />
    </main>
  )
}
