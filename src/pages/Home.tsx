import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { HelpCircle, ChevronDown } from 'lucide-react'
import { supabase, Destination, DriverProfile } from '../lib/supabase'
import WhatsAppButton from '../components/WhatsAppButton'
import Footer from '../components/Footer'
import HeroSection from '../components/HeroSection'
import { TripCard, STATIC_TRIPS } from '../data/trips'
import { useI18n } from '../context/I18nContext'

// Lazy-loaded sections
const BookingForm = lazy(() => import('../components/BookingForm'))
const FleetAndExperience = lazy(() => import('../components/FleetAndExperience'))
const ReviewsSection = lazy(() => import('../components/ReviewsSection'))
const TripsSection = lazy(() => import('../components/TripsSection'))

function SectionSkeleton() {
  return (
    <div className="py-16 px-4 animate-pulse">
      <div className="mx-auto max-w-[1280px] space-y-4">
        <div className="h-4 w-32 bg-sand rounded" />
        <div className="h-8 w-64 bg-sand rounded" />
        <div className="h-40 bg-sand/60 rounded-3xl" />
      </div>
    </div>
  )
}

function DeferredSection({
  children,
  id,
  className = '',
  rootMargin = '150px 0px',
  fallback,
}: {
  children: ReactNode
  id?: string
  className?: string
  rootMargin?: string
  fallback: ReactNode
}) {
  const markerRef = useRef<HTMLDivElement>(null)
  const [isNearViewport, setIsNearViewport] = useState(false)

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
  const { t } = useI18n()
  const [driverProfile, setDriverProfile] = useState<DriverProfile | null>(null)
  const [selectedTrip, setSelectedTrip] = useState<TripCard | null>(null)

  useEffect(() => {
    supabase
      .from('driver_profile')
      .select('id,name,title,photo_url,bio,phone,experience_years,car_model,rating,reviews_count,is_available')
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setDriverProfile(data as DriverProfile)
      })
  }, [])

  return (
    <main className="min-h-screen bg-paper text-ink overflow-x-hidden">
      {/* Hero Section with 5-Photo Animated Slideshow and Lighter Glass Effect */}
      <HeroSection />

      {/* Trips Section: Intercity, Airport, Over-Day Tours & Excursions */}
      <DeferredSection
        rootMargin="250px 0px"
        fallback={<div aria-hidden="true" className="min-h-[420px] bg-paper sm:min-h-[560px]" />}
      >
        <Suspense fallback={<SectionSkeleton />}>
          <TripsSection
            onSelectTrip={(trip) => setSelectedTrip(trip)}
          />
        </Suspense>
      </DeferredSection>

      {/* Replaced Section: Fleet & Tourist Experience (Tourists with cars, VIP services) */}
      <DeferredSection id="fleet" rootMargin="100px 0px" fallback={<SectionSkeleton />}>
        <Suspense fallback={<SectionSkeleton />}>
          <FleetAndExperience phone={driverProfile?.phone} />
        </Suspense>
      </DeferredSection>

      {/* Reviews Section */}
      <DeferredSection id="reviews" rootMargin="100px 0px" fallback={<SectionSkeleton />}>
        <Suspense fallback={<SectionSkeleton />}>
          <ReviewsSection />
        </Suspense>
      </DeferredSection>

      {/* Booking Form Section */}
      <DeferredSection
        id="book"
        rootMargin="500px 0px"
        fallback={<div aria-hidden="true" className="min-h-[620px] bg-sand/70 sm:min-h-[680px]" />}
      >
        <section className="bg-sand/70 py-10 sm:py-20 px-4 sm:px-6 border-t border-ink/10">
          <div className="mx-auto max-w-4xl">
            <div className="text-center mb-6 sm:mb-10">
              <p className="label text-nile">{t('booking.label')}</p>
              <h2 className="mt-1 text-2xl sm:text-4xl font-black leading-tight text-ink">
                {t('booking.heading')}
              </h2>
              <p className="mt-1.5 text-muted max-w-xl mx-auto text-xs sm:text-sm">
                {t('booking.sub')}
              </p>
            </div>

            <Suspense fallback={<div className="min-h-[400px]" aria-busy="true" />}>
              <BookingForm
                selectedTrip={selectedTrip}
                onClearSelectedTrip={() => setSelectedTrip(null)}
              />
            </Suspense>
          </div>
        </section>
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
      <Footer phone={driverProfile?.phone} />

      {/* Floating WhatsApp Button */}
      <WhatsAppButton phone={driverProfile?.phone} />
    </main>
  )
}
