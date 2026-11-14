import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { HelpCircle, ChevronDown } from 'lucide-react'
import { supabase, Destination, DriverProfile } from '../lib/supabase'
import WhatsAppButton from '../components/WhatsAppButton'
import Footer from '../components/Footer'
import { TripCard } from '../data/trips'

// Below-the-fold sections are loaded only when a visitor approaches them.
const BookingForm = lazy(() => import('../components/BookingForm'))
const MeetMostafa = lazy(() => import('../components/MeetMostafa'))
const ReviewsSection = lazy(() => import('../components/ReviewsSection'))
const TripsSection = lazy(() => import('../components/TripsSection'))

// Lightweight skeleton while lazy sections load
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
  const [dests, setDests] = useState<Destination[]>([])
  const [driverProfile, setDriverProfile] = useState<DriverProfile | null>(null)
  const [selectedTrip, setSelectedTrip] = useState<TripCard | null>(null)

  useEffect(() => {
    // Parallel fetches — both fire simultaneously instead of sequentially
    Promise.all([
      supabase
        .from('destinations')
        // Only the columns TripsSection + BookingForm actually read
        .select('id,slug,name,description,image_url,est_price_egp,pickup_default,dropoff_default,duration,distance,highlights,badge,is_active,sort_order')
        .eq('is_active', true)
        .order('sort_order'),
      supabase
        .from('driver_profile')
        // Only the columns used across Home / MeetMostafa / WhatsAppButton / Footer
        .select('id,name,title,photo_url,bio,phone,experience_years,car_model,rating,reviews_count,is_available')
        .limit(1)
        .maybeSingle(),
    ]).then(([destsRes, profileRes]) => {
      setDests(destsRes.data ?? [])
      if (profileRes.data) setDriverProfile(profileRes.data as DriverProfile)
    })
  }, [])

  return (
    <main className="min-h-screen bg-paper text-ink overflow-x-hidden">
      {/* Hero Section (Compact & punchy on mobile) */}
      <section className="relative flex min-h-[65vh] sm:min-h-[80vh] items-center justify-center overflow-hidden bg-ink pt-20 pb-10 sm:pt-28 sm:pb-16">
        <div className="absolute inset-0 z-0">
          <img
            src="https://images.unsplash.com/photo-1506197603052-3cc9c3a201bd?auto=format&fit=crop&w=1280&q=60"
            srcSet="https://images.unsplash.com/photo-1506197603052-3cc9c3a201bd?auto=format&fit=crop&w=640&q=60 640w, https://images.unsplash.com/photo-1506197603052-3cc9c3a201bd?auto=format&fit=crop&w=800&q=60 800w, https://images.unsplash.com/photo-1506197603052-3cc9c3a201bd?auto=format&fit=crop&w=1280&q=60 1280w, https://images.unsplash.com/photo-1506197603052-3cc9c3a201bd?auto=format&fit=crop&w=1920&q=60 1920w"
            sizes="100vw"
            alt="Luxor ancient temples and Nile River"
            className="h-full w-full object-cover"
            decoding="async"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/75 to-ink/40" />
        </div>

        {/* Hero Content */}
        <div className="relative z-10 mx-auto max-w-[1280px] px-4 sm:px-6 text-center text-white">
          <h1 className="text-3xl sm:text-5xl lg:text-7xl font-black leading-tight sm:leading-[0.96] tracking-tight text-white">
            Explore Egypt with <br />
            <span className="text-sand underline decoration-nile decoration-4 underline-offset-6">
              {driverProfile?.name || 'Captain Mostafa'}.
            </span>
          </h1>

          <p className="mx-auto mt-3 sm:mt-5 max-w-2xl text-xs sm:text-base text-sand/90 font-medium leading-relaxed">
            Private journeys from Luxor to West Bank, Aswan, Red Sea, and Cairo. Clean air-conditioned car. Pay cash at destination.
          </p>

          {/* CTA Buttons */}
          <div className="mt-6 sm:mt-8 flex flex-wrap items-center justify-center gap-3">
            <a href="#trips" className="pill-nile text-xs sm:text-sm font-bold py-3 px-6 shadow-md">
              View Trips & Rates
            </a>
            <a href="#book" className="pill-white text-xs sm:text-sm font-bold py-3 px-6 shadow-md">
              Book Custom Ride
            </a>
          </div>
        </div>
      </section>

      {/* Trips Cards Section (Mobile swipe carousel + Desktop grid) */}
      <DeferredSection
        rootMargin="250px 0px"
        fallback={<div aria-hidden="true" className="min-h-[420px] bg-paper sm:min-h-[560px]" />}
      >
        <Suspense fallback={<SectionSkeleton />}>
          <TripsSection
            customDestinations={dests}
            onSelectTrip={(trip) => setSelectedTrip(trip)}
          />
        </Suspense>
      </DeferredSection>

      {/* Meet Mostafa Section — lazy loaded, below the fold */}
      <DeferredSection id="about" rootMargin="100px 0px" fallback={<SectionSkeleton />}>
        <Suspense fallback={<SectionSkeleton />}>
          <MeetMostafa driverProfile={driverProfile} />
        </Suspense>
      </DeferredSection>

      {/* Reviews Section — lazy loaded, below the fold */}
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
              <p className="label text-nile">Direct Reservation</p>
              <h2 className="mt-1 text-2xl sm:text-4xl font-black leading-tight text-ink">
                Reserve your private ride.
              </h2>
              <p className="mt-1.5 text-muted max-w-xl mx-auto text-xs sm:text-sm">
                Pay cash at dropoff. Captain Mostafa confirms directly via WhatsApp.
              </p>
            </div>

            <Suspense fallback={<div className="min-h-[400px]" aria-busy="true" />}>
              <BookingForm
                destinations={dests}
                selectedTrip={selectedTrip}
                onClearSelectedTrip={() => setSelectedTrip(null)}
              />
            </Suspense>
          </div>
        </section>
      </DeferredSection>

      {/* FAQ Section: Collapsible Accordion (Saves 500px of mobile height!) */}
      <section className="py-10 sm:py-20 px-4 sm:px-6 bg-paper border-t border-ink/10">
        <div className="mx-auto max-w-3xl">
          <div className="text-center mb-6 sm:mb-10">
            <p className="label text-nile">Quick Answers</p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-black text-ink">Frequently Asked Questions</h2>
          </div>

          <div className="space-y-3">
            <details className="group rounded-2xl bg-sand/40 border border-ink/10 p-4 transition-all open:bg-white open:shadow-sm">
              <summary className="flex cursor-pointer items-center justify-between font-bold text-sm sm:text-base text-ink list-none">
                <span className="flex items-center gap-2">
                  <HelpCircle className="h-4 w-4 text-nile shrink-0" />
                  How do I pay? Do you accept cards?
                </span>
                <ChevronDown className="h-4 w-4 text-muted transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-2 text-xs sm:text-sm text-muted leading-relaxed pl-6">
                No credit cards needed online. You pay Captain Mostafa directly in cash in Egyptian Pounds (EGP) at the end of the trip. Converted currency prices are display-only daily estimates.
              </p>
            </details>

            <details className="group rounded-2xl bg-sand/40 border border-ink/10 p-4 transition-all open:bg-white open:shadow-sm">
              <summary className="flex cursor-pointer items-center justify-between font-bold text-sm sm:text-base text-ink list-none">
                <span className="flex items-center gap-2">
                  <HelpCircle className="h-4 w-4 text-nile shrink-0" />
                  What if my flight or train is delayed?
                </span>
                <ChevronDown className="h-4 w-4 text-muted transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-2 text-xs sm:text-sm text-muted leading-relaxed pl-6">
                Mostafa monitors your flight or train number for free. He will be waiting for you holding a sign with your name at zero extra charge.
              </p>
            </details>

            <details className="group rounded-2xl bg-sand/40 border border-ink/10 p-4 transition-all open:bg-white open:shadow-sm">
              <summary className="flex cursor-pointer items-center justify-between font-bold text-sm sm:text-base text-ink list-none">
                <span className="flex items-center gap-2">
                  <HelpCircle className="h-4 w-4 text-nile shrink-0" />
                  Will the driver rush me at temples?
                </span>
                <ChevronDown className="h-4 w-4 text-muted transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-2 text-xs sm:text-sm text-muted leading-relaxed pl-6">
                Never. All rides are 100% private. You set your own pace and Mostafa waits as long as you want.
              </p>
            </details>

            <details className="group rounded-2xl bg-sand/40 border border-ink/10 p-4 transition-all open:bg-white open:shadow-sm">
              <summary className="flex cursor-pointer items-center justify-between font-bold text-sm sm:text-base text-ink list-none">
                <span className="flex items-center gap-2">
                  <HelpCircle className="h-4 w-4 text-nile shrink-0" />
                  Are there forced souvenir stops?
                </span>
                <ChevronDown className="h-4 w-4 text-muted transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-2 text-xs sm:text-sm text-muted leading-relaxed pl-6">
                Zero commission stops. Mostafa never forces you into unwanted alabaster or perfume shops.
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
