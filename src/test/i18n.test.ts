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

    expect(LANGUAGES.find((l) => l.code === 'zh')?.flag).toBe('\uD83C\uDDE8\uD83C\uDDF3')
    expect(LANGUAGES.find((l) => l.code === 'fr')?.flag).toBe('\uD83C\uDDEB\uD83C\uDDF7')
    expect(LANGUAGES.find((l) => l.code === 'de')?.flag).toBe('\uD83C\uDDE9\uD83C\uDDEA')
    expect(LANGUAGES.find((l) => l.code === 'it')?.flag).toBe('\uD83C\uDDEE\uD83C\uDDF9')
    expect(LANGUAGES.find((l) => l.code === 'es')?.flag).toBe('\uD83C\uDDEA\uD83C\uDDF8')
    expect(LANGUAGES.find((l) => l.code === 'en')?.flag).toBe('\uD83C\uDDEC\uD83C\uDDE7')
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
    expect(result.current.t('nav.trips')).toBe('\u884c\u7a0b\u4e0e\u4ef7\u683c')
  })

  it('translates fleet.freeWifi across all 7 supported languages', () => {
    const { result } = renderHook(() => useI18n(), { wrapper })

    const expectedMap = {
      en: 'Free Wi-Fi',
      ar: '\u0648\u0627\u064a \u0641\u0627\u064a \u0645\u062c\u0627\u0646\u064a',
      de: 'Kostenloses WLAN',
      fr: 'Wi-Fi gratuit',
      es: 'Wi-Fi gratis',
      it: 'Wi-Fi gratuito',
      zh: '\u514d\u8d39 Wi-Fi',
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
      ar: '\u062a\u0635\u0645\u064a\u0645',
      de: 'Design von',
      fr: 'Con\u00e7u par',
      es: 'Dise\u00f1ado por',
      it: 'Progettato da',
      zh: '\u8bbe\u8ba1\uff1a',
    } as const

    for (const [code, expectedText] of Object.entries(expectedMap)) {
      act(() => {
        result.current.setLang(code as keyof typeof expectedMap)
      })
      expect(result.current.lang).toBe(code)
      expect(result.current.t('footer.designBy')).toBe(expectedText)
    }
  })
})
