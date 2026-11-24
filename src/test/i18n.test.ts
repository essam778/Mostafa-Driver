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

    expect(LANGUAGES.find((l) => l.code === 'zh')?.flag).toBe('🇨🇳')
    expect(LANGUAGES.find((l) => l.code === 'fr')?.flag).toBe('🇫🇷')
    expect(LANGUAGES.find((l) => l.code === 'de')?.flag).toBe('🇩🇪')
    expect(LANGUAGES.find((l) => l.code === 'it')?.flag).toBe('🇮🇹')
    expect(LANGUAGES.find((l) => l.code === 'es')?.flag).toBe('🇪🇸')
    expect(LANGUAGES.find((l) => l.code === 'en')?.flag).toBe('🇬🇧')
  })

  it('translates correctly across multiple languages', () => {
    const { result } = renderHook(() => useI18n(), { wrapper })

    expect(result.current.t('hero.companyName')).toBe('Submarina Trips')

    act(() => { result.current.setLang('fr') })
    expect(result.current.lang).toBe('fr')
    expect(result.current.t('nav.trips')).toBe('Trajets & Tarifs')

    act(() => { result.current.setLang('de') })
    expect(result.current.lang).toBe('de')
    expect(result.current.t('nav.trips')).toBe('Routen & Preise')

    act(() => { result.current.setLang('it') })
    expect(result.current.lang).toBe('it')
    expect(result.current.t('nav.trips')).toBe('Rotte & Tariffe')

    act(() => { result.current.setLang('es') })
    expect(result.current.lang).toBe('es')
    expect(result.current.t('nav.trips')).toBe('Rutas y Tarifas')

    act(() => { result.current.setLang('zh') })
    expect(result.current.lang).toBe('zh')
    expect(result.current.t('nav.trips')).toBe('行程与价格')
  })

  it('translates fleet.freeWifi across all 7 supported languages', () => {
    const { result } = renderHook(() => useI18n(), { wrapper })

    const expectedMap = {
      en: 'Free Wi-Fi',
      ar: 'واي فاي مجاني',
      de: 'Kostenloses WLAN',
      fr: 'Wi-Fi gratuit',
      es: 'Wi-Fi gratis',
      it: 'Wi-Fi gratuito',
      zh: '免费 Wi-Fi',
    } as const

    for (const [code, expectedText] of Object.entries(expectedMap)) {
      act(() => {
        result.current.setLang(code as keyof typeof expectedMap)
      })
      expect(result.current.lang).toBe(code)
      expect(result.current.t('fleet.freeWifi')).toBe(expectedText)
    }
  })

  it('translates footer.designBy across all 7 supported languages', () => {
    const { result } = renderHook(() => useI18n(), { wrapper })

    const expectedMap = {
      en: 'Design by',
      ar: 'تصميم',
      de: 'Design von',
      fr: 'Conçu par',
      es: 'Diseñado por',
      it: 'Progettato da',m      zh: '设计：',m    } as constmm    for (const [code, expectedText] of Object.entries(expectedMap)) {
      act(() => {
        result.current.setLang(code as keyof typeof expectedMap)
      })
      expect(result.current.lang).toBe(code)
      expect(result.current.t('footer.designBy')).toBe(expectedText)
    }
  })
})
