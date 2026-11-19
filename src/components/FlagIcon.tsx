import React from 'react'

export type FlagCode = 'en' | 'fr' | 'de' | 'it' | 'es' | 'zh' | 'ar'

export function FlagIcon({ code, className = 'w-5 h-3.5' }: { code: FlagCode; className?: string }) {
  switch (code) {
    case 'en':
      // United Kingdom Union Jack
      return (
        <svg viewBox="0 0 60 40" className={`${className} inline-block rounded-[2px] shadow-sm shrink-0`} aria-hidden="true">
          <clipPath id="s">
            <path d="M0,0 v40 h60 v-40 z"/>
          </clipPath>
          <clipPath id="t">
            <path d="M30,20 L60,40 H0 z M30,20 L60,0 H0 z"/>
          </clipPath>
          <g clipPath="url(#s)">
            <path d="M0,0 v40 h60 v-40 z" fill="#012169"/>
            <path d="M0,0 L60,40 M60,0 L0,40" stroke="#fff" strokeWidth="6"/>
            <path d="M0,0 L60,40 M60,0 L0,40" clipPath="url(#t)" stroke="#C8102E" strokeWidth="4"/>
            <path d="M30,0 v40 M0,20 h60" stroke="#fff" strokeWidth="10"/>
            <path d="M30,0 v40 M0,20 h60" stroke="#C8102E" strokeWidth="6"/>
          </g>
        </svg>
      )

    case 'fr':
      // France Tricolore (Blue, White, Red)
      return (
        <svg viewBox="0 0 3 2" className={`${className} inline-block rounded-[2px] shadow-sm shrink-0`} aria-hidden="true">
          <rect width="1" height="2" fill="#002395" />
          <rect width="1" height="2" x="1" fill="#FFFFFF" />
          <rect width="1" height="2" x="2" fill="#ED2939" />
        </svg>
      )

    case 'de':
      // Germany (Black, Red, Gold)
      return (
        <svg viewBox="0 0 5 3" className={`${className} inline-block rounded-[2px] shadow-sm shrink-0`} aria-hidden="true">
          <rect width="5" height="1" y="0" fill="#000000" />
          <rect width="5" height="1" y="1" fill="#DD0000" />
          <rect width="5" height="1" y="2" fill="#FFCE00" />
        </svg>
      )

    case 'it':
      // Italy (Green, White, Red)
      return (
        <svg viewBox="0 0 3 2" className={`${className} inline-block rounded-[2px] shadow-sm shrink-0`} aria-hidden="true">
          <rect width="1" height="2" fill="#009246" />
          <rect width="1" height="2" x="1" fill="#FFFFFF" />
          <rect width="1" height="2" x="2" fill="#CE2B37" />
        </svg>
      )

    case 'es':
      // Spain (Red, Yellow, Red)
      return (
        <svg viewBox="0 0 3 2" className={`${className} inline-block rounded-[2px] shadow-sm shrink-0`} aria-hidden="true">
          <rect width="3" height="0.5" y="0" fill="#AA151B" />
          <rect width="3" height="1" y="0.5" fill="#F1BF00" />
          <rect width="3" height="0.5" y="1.5" fill="#AA151B" />
        </svg>
      )

    case 'zh':
      // China (Red with Yellow 5 Stars)
      return (
        <svg viewBox="0 0 30 20" className={`${className} inline-block rounded-[2px] shadow-sm shrink-0`} aria-hidden="true">
          <rect width="30" height="20" fill="#DE2910" />
          <polygon points="5,2 6.2,5.6 2.5,3.4 7.5,3.4 3.8,5.6" fill="#FFDE00" transform="translate(1, 1) scale(1.6)" />
          <circle cx="10" cy="2.5" r="0.7" fill="#FFDE00" />
          <circle cx="12" cy="4.5" r="0.7" fill="#FFDE00" />
          <circle cx="12" cy="7.5" r="0.7" fill="#FFDE00" />
          <circle cx="10" cy="9.5" r="0.7" fill="#FFDE00" />
        </svg>
      )

    case 'ar':
      // Egypt (Red, White, Black with Golden Eagle)
      return (
        <svg viewBox="0 0 3 2" className={`${className} inline-block rounded-[2px] shadow-sm shrink-0`} aria-hidden="true">
          <rect width="3" height="0.67" y="0" fill="#C8102E" />
          <rect width="3" height="0.67" y="0.67" fill="#FFFFFF" />
          <rect width="3" height="0.66" y="1.34" fill="#000000" />
          <circle cx="1.5" cy="1" r="0.18" fill="#C5A059" />
        </svg>
      )

    default:
      return null
  }
}
