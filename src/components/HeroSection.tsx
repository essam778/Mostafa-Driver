import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ShieldCheck, ChevronRight, MapPin, Compass } from 'lucide-react'
import { useI18n } from '../context/I18nContext'
import { APP_CONFIG } from '../lib/config'

interface HeroSlide {
  url: string
  avifUrl?: string
  alt: string
  caption: string
  location: string
  width: number
  height: number
}

const HERO_SLIDES: HeroSlide[] = [
  {
    url: '/images/hero-1.webp',
    avifUrl: '/images/hero-1-1600.avif',
    alt: 'Ancient Kom Ombo Temple on the Nile River illuminated at night',
    caption: 'Kom Ombo Temple & River Nile Highway',
    location: 'Aswan & Kom Ombo',
    width: 1600,
    height: 873,
  },
  {
    url: '/images/hero-2.webp',
    avifUrl: '/images/hero-2.avif',
    alt: 'Luxor Day Tour ancient Thebes monument columns and tombs',
    caption: 'Luxor West Bank & Valley of the Kings',
    location: 'West Bank, Luxor',
    width: 720,
    height: 540,
  },
  {
    url: '/images/hero-3.webp',
    avifUrl: '/images/hero-3.avif',
    alt: 'Luxor Temple illuminated at night with magnificent illuminated pillars',
    caption: 'Luxor Temple by Night & Avenue of Sphinxes',
    location: 'Luxor, Egypt',
    width: 736,
    height: 552,
  },
  {
    url: '/images/hero-4.webp',
    avifUrl: '/images/hero-4.avif',
    alt: 'Crystal clear turquoise Red Sea coast and luxury chauffeur routes',
    caption: 'Red Sea Coastal Transfer & Resorts',
    location: 'Hurghada & El Gouna',
    width: 735,
    height: 490,
  },
  {
    url: '/images/hero-5.webp',
    avifUrl: '/images/hero-5.avif',
    alt: 'Majestic ancient Egyptian temple architecture in Luxor',
    caption: 'Karnak & Luxor Temple Private Circuits',
    location: 'East Bank, Luxor',
    width: 735,
    height: 490,
  },
]

export default function HeroSection() {
  const { t, lang, isRtl } = useI18n()
  const [currentIndex, setCurrentIndex] = useState(0)
  const [slidesReady, setSlidesReady] = useState(false)

  // Delay mounting background carousel slides 2-5 until after initial render is idle
  useEffect(() => {
    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      const handle = (window as any).requestIdleCallback(() => setSlidesReady(true), { timeout: 3000 })
      return () => (window as any).cancelIdleCallback(handle)
    }
    const timer = setTimeout(() => setSlidesReady(true), 2000)
    return () => clearTimeout(timer)
  }, [])

  // Cycle through 5 photos one after another with smooth animation
  useEffect(() => {
    if (!slidesReady) return
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % HERO_SLIDES.length)
    }, APP_CONFIG.heroSlideIntervalMs)
    return () => clearInterval(timer)
  }, [slidesReady])

  return (
    <section className="relative flex min-h-[75vh] sm:min-h-[88vh] items-center justify-center overflow-hidden bg-ink pt-24 pb-14 sm:pt-32 sm:pb-20">
      {/* 5-Photo Carousel Background with Smooth Cross-Fade Animation */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        {HERO_SLIDES.map((slide, idx) => {
          if (idx > 0 && !slidesReady) return null
          const isActive = idx === currentIndex
          return (
            <div
              key={slide.url}
              className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                isActive ? 'opacity-100 z-10' : 'opacity-0 z-0'
              }`}
            >
              {idx === 0 ? (
                <picture>
                  <source
                    type="image/avif"
                    srcSet="/images/hero-1-480.avif 480w, /images/hero-1-800.avif 800w, /images/hero-1-1200.avif 1200w, /images/hero-1-1600.avif 1600w"
                    sizes="100vw"
                  />
                  <source
                    type="image/webp"
                    srcSet="/images/hero-1-480.webp 480w, /images/hero-1-800.webp 800w, /images/hero-1-1200.webp 1200w, /images/hero-1-1600.webp 1600w"
                    sizes="100vw"
                  />
                  <img
                    src="/images/hero-1-800.webp"
                    alt={slide.alt}
                    className={`h-full w-full object-cover transition-transform duration-[6000ms] ease-out ${
                      isActive ? 'scale-105' : 'scale-100'
                    }`}
                    loading="eager"
                    decoding="sync"
                    {...({ fetchpriority: 'high' } as any)}
                    width={slide.width}
                    height={slide.height}
                  />
                </picture>
              ) : (
                <picture>
                  {slide.avifUrl && <source type="image/avif" srcSet={slide.avifUrl} />}
                  <img
                    src={slide.url}
                    alt={slide.alt}
                    className={`h-full w-full object-cover transition-transform duration-[6000ms] ease-out ${
                      isActive ? 'scale-105' : 'scale-100'
                    }`}
                    loading="lazy"
                    decoding="async"
                    {...({ fetchpriority: 'low' } as any)}
                    width={slide.width}
                    height={slide.height}
                  />
                </picture>
              )}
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

        {/* Brand Slogan: [Drive Safe Pay Less] */}
        <div className="mt-5 sm:mt-6 flex justify-center">
          <div className="inline-flex max-w-full items-center gap-2.5 rounded-full bg-black/40 backdrop-blur-md px-5 py-2 border border-amber-300/40 text-amber-300 shadow-xl drop-shadow">
            <span className="flex h-2 w-2 shrink-0 rounded-full bg-amber-400 animate-ping" />
            <span className="min-w-0 break-words text-xs sm:text-sm font-black tracking-widest uppercase">
              {t('hero.slogan')}
            </span>
          </div>
        </div>

        {/* CTA Buttons */}
        <div className="mt-8 sm:mt-10 flex flex-wrap items-center justify-center gap-3.5">
          <a
            href="#trips"
            className="inline-flex items-center gap-2 rounded-full bg-nile px-7 py-3 text-xs sm:text-sm font-bold text-white shadow-xl hover:bg-nile/90 hover:scale-105 transition-all duration-200"
          >
            <span>{t('hero.viewTrips')}</span>
            <ChevronRight className="h-4 w-4 rtl:rotate-180" />
          </a>
          <Link
            to={`/${lang}/book`}
            className="inline-flex items-center gap-2 rounded-full bg-white/95 text-ink px-7 py-3 text-xs sm:text-sm font-bold shadow-xl hover:bg-sand hover:scale-105 transition-all duration-200"
          >
            <span>{t('hero.bookCustom')}</span>
          </Link>
        </div>

        {/* Carousel Navigation Dots */}
        <div className="mt-8 sm:mt-12 flex items-center justify-center gap-1 sm:gap-2">
          {HERO_SLIDES.map((slide, i) => (
            <button
              key={slide.caption}
              type="button"
              onClick={() => setCurrentIndex(i)}
              aria-label={`Go to slide ${i + 1}`}
              className="flex h-11 w-11 sm:h-8 sm:w-8 items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <span
                className={`block h-2 rounded-full transition-all duration-300 ${
                  i === currentIndex ? 'w-7 bg-amber-400 shadow-md' : 'w-2 bg-white/40 hover:bg-white/70'
                }`}
              />
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
