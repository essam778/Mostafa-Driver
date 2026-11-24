import { describe, it, expect } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { I18nProvider, useI18n, LANGUAGES } from '../context/I18nContext'
import React from 'react'

describe('I18n Context & Multi-Language Support', () => {
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    React.createElement(I18nProvider, null, children)
  )

  it('provides all requested languages with flags: zh, fr, en, it, es, de', () => {
    const codes = LANGUAGES.map((l) => l.code)
    expect(codes).toContain('en')
    expect(codes).toContain('fr')
    expect(codes).toContain('de')
    expect(codes).toContain('it')
    expect(codes).toContain('es')
    expect(codes).toContain('zh')

    // Verify flags are present next to each language
    const zh = LANGUAGES.find((l) => l.code === 'zh')
    expect(zh?.flag).toBe('🇨🇳')

    const fr = LANGUAGES.find((l) => l.code === 'fr')
    expect(fr?.flag).toBe('🇫🇷')

    const de = LANGUAGES.find((l) => l.code === 'de')
    expect(de?.flag).toBe('🇩🇪')

    const it = LANGUAGES.find((l) => l.code === 'it')
    expect(it?.flag).toBe('🇮🇹')

    const es = LANGUAGES.find((l) => l.code === 'es')
    expect(es?.flag).toBe('🇪🇸')

    const en = LANGUAGES.find((l) => l.code === 'en')
    expect(en?.flag).toBe('🇬🇧')
  })

  it('translates correctly across multiple languages', () => {
    const { result } = renderHook(() => useI18n(), { wrapper })

    // English
    expect(result.current.t('hero.companyName')).toBe('Submarina Trips')

    // French
    act(() => {
      result.current.setLang('fr')
    })
    expect(result.current.lang).toBe('fr')
    expect(result.current.t('nav.trips')).toBe('Trajets & Tarifs')

    // German
    act(() => {
      result.current.setLang('de')
    })
    expect(result.current.lang).toBe('de')
    expect(result.current.t('nav.trips')).toBe('Routen & Preise')

    // Italian
    act(() => {
      result.current.setLang('it')
    })
    expect(result.current.lang).toBe('it')
    expect(result.current.t('nav.trips')).toBe('Rotte & Tariffe')

    // Spanish
    act(() => {
      result.current.setLang('es')
    })
    expect(result.current.lang).toBe('es')
    expect(result.current.t('nav.trips')).toBe('Rutas y Tarifas')

    // Chinese
    act(() => {
      result.current.setLang('zh')
    })
    expect(result.current.lang).toBe('zh')
    expect(result.current.t('nav.trips')).toBe('行程与价格')
  })

  it('translates fleet.freeWifi across all 7 supported languages', () => {
    const { result } = renderHook(() => useI18n(), { wrapper })

    const expectedMap: Record<string, string> = {
      en: 'Free Wi-Fi',
      ar: 'واي فاي مجاني',
      de: 'Kostenloses WLAN',
      fr: 'Wi-Fi gratuit',
      es: 'Wi-Fi gratis',
      it: 'Wi-Fi gratuito',
      zh: '免费 Wi-Fi',
    }

    for (const [code, expectedText] of Object.entries(expectedMap)) {
      act(() => {
        result.current.setLang(code as any)
      })
      expect(result.current.lang).toBe(code)
      expect(result.current.t('fleet.freeWifi')).toBe(expectedText)
    }
  })
})
