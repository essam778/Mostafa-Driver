import { useState, useEffect } from 'react'
import { Sparkles, ShieldCheck, ChevronRight, MapPin, Compass } from 'lucide-react'
import { useI18n } from '../context/I18nContext'

interface HeroSlide {
  url: string
  alt: string
  caption: string
  location: string
}

const HERO_SLIDES: HeroSlide[] = [
  {
    url: 'https://images.unsplash.com/photo-1506197603052-3cc9c3a201bd?auto=format&fit=crop&w=1920&q=80',
    alt: 'Ancient Luxor Temple Columns bathed in warm golden twilight',
    caption: 'Luxor Temple & Avenue of Sphinxes',
    location: 'Luxor, Egypt',
  },
  {
    url: 'https://images.unsplash.com/photo-1568322445389-f64ac2515020?auto=format&fit=crop&w=1920&q=80',
    alt: 'Sunrise hot air balloons drifting over Luxor West Bank and Valley of the Kings',
    caption: 'Sunrise Balloon Flight over West Bank',
    location: 'West Bank, Luxor',
  },
  {
    url: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=1920&q=80',
    alt: 'Crystal clear turquoise Red Sea coast and luxury resorts in Hurghada',
    caption: 'Red Sea Coastal Transfer & Resorts',
    location: 'Hurghada & El Gouna',
  },
  {
    url: 'https://images.unsplash.com/photo-1539650116574-8efeb43e2750?auto=format&fit=crop&w=1920&q=80',
    alt: 'Traditional Nile River felucca sailing at sunset in Aswan',
    caption: 'Nile Valley Overland & Temple Routes',
    location: 'Aswan & Kom Ombo',
  },
  {
    url: 'https://images.unsplash.com/photo-1503177119275-0aa32b3a9368?auto=format&fit=crop&w=1920&q=80',
    alt: 'Scenic private transfer on Egypt desert highway towards ancient pyramids',
    caption: 'VIP Long Distance Chauffeur Service',
    location: 'Cairo & Giza Pyramids',
  },
]

export default function HeroSection() {
  const { t, lang, isRtl } = useI18n()
  const [currentIndex, setCurrentIndex] = useState(0)

  // Cycle through 5 photos one after another with smooth animation
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % HERO_SLIDES.length)
    }, 4500)
    return () => clearInterval(timer)
  }, [])

  return (
    <section className="relative flex min-h-[75vh] sm:min-h-[88vh] items-center justify-center overflow-hidden bg-ink pt-24 pb-14 sm:pt-32 sm:pb-20">
      {/* 5-Photo Carousel Background with Smooth Cross-Fade Animation */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        {HERO_SLIDES.map((slide, idx) => {
          const isActive = idx === currentIndex
          return (
            <div
              key={slide.url}
              className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                isActive ? 'opacity-100 z-10' : 'opacity-0 z-0'
              }`}
            >
              <img
                src={slide.url}
                alt={slide.alt}
                className={`h-full w-full object-cover transition-transform duration-[6000ms] ease-out ${
                  isActive ? 'scale-105' : 'scale-100'
                }`}
                loading={idx === 0 ? 'eager' : 'lazy'}
                decoding="async"
              />
            </div>
          )
        })}

        {/* Less glassy, lighter gradient overlay so the photos behind the words are clearly visible */}
        <div className="absolute inset-0 z-15 bg-gradient-to-t from-ink/85 via-ink/35 to-ink/25" />
        <div className="absolute inset-0 z-15 bg-radial-gradient from-transparent via-black/20 to-black/60 pointer-events-none" />
      </div>

      {/* Hero Content */}
      <div className="relative z-20 mx-auto max-w-[1280px] px-4 sm:px-6 text-center text-white">
        {/* Main Tourism Headline */}
        <h1 className="text-3xl sm:text-5xl lg:text-7xl font-black leading-tight sm:leading-[1.02] tracking-tight text-white drop-shadow-md">
          {lang === 'zh' ? (
            <>
              <span>{t('hero.explore')}</span>{' '}
              <span className="inline-block mt-1 sm:mt-2 text-transparent bg-clip-text bg-gradient-to-r from-sand via-amber-200 to-white underline decoration-nile decoration-4 sm:decoration-6 underline-offset-8">
                {t('hero.companyName')}
              </span>{' '}
              <span>{t('hero.explorePost')}</span>
            </>
          ) : (
            <>
              <span>{t('hero.explore')}</span>
              <span className="block mt-1 sm:mt-2 text-transparent bg-clip-text bg-gradient-to-r from-sand via-amber-200 to-white underline decoration-nile decoration-4 sm:decoration-6 underline-offset-8">
                {' '}{t('hero.companyName')}
              </span>
            </>
          )}
        </h1>

        {/* Subtitle about tourism and trips */}
        <p className="mx-auto mt-4 sm:mt-6 max-w-2xl text-xs sm:text-base lg:text-lg text-sand/95 font-medium leading-relaxed drop-shadow">
          {t('hero.sub')}
        </p>

        {/* CTA Buttons */}
        <div className="mt-8 sm:mt-10 flex flex-wrap items-center justify-center gap-3.5">
          <a
            href="#trips"
            className="inline-flex items-center gap-2 rounded-full bg-nile px-7 py-3 text-xs sm:text-sm font-bold text-white shadow-xl hover:bg-nile/90 hover:scale-105 transition-all duration-200"
          >
            <span>{t('hero.viewTrips')}</span>
            <ChevronRight className="h-4 w-4 rtl:rotate-180" />
          </a>
          <a
            href="#book"
            className="inline-flex items-center gap-2 rounded-full bg-white/95 text-ink px-7 py-3 text-xs sm:text-sm font-bold shadow-xl hover:bg-sand hover:scale-105 transition-all duration-200"
          >
            <span>{t('hero.bookCustom')}</span>
          </a>
        </div>

        {/* Carousel Navigation Dots */}
        <div className="mt-8 sm:mt-12 flex items-center justify-center gap-2">
          {HERO_SLIDES.map((slide, i) => (
            <button
              key={slide.caption}
              type="button"
              onClick={() => setCurrentIndex(i)}
              aria-label={`Go to slide ${i + 1}`}
              className={`h-2 rounded-full transition-all duration-300 ${
                i === currentIndex ? 'w-7 bg-amber-400 shadow-md' : 'w-2 bg-white/40 hover:bg-white/70'
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
