import { describe, it, expect } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { I18nProvider, useI18n } from '../context/I18nContext'
import React from 'react'

describe('I18n Context & Translations', () => {
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    React.createElement(I18nProvider, null, children)
  )

  it('provides default english language and translations', () => {
    const { result } = renderHook(() => useI18n(), { wrapper })
    expect(result.current.lang).toBe('en')
    expect(result.current.isRtl).toBe(false)
    expect(result.current.t('nav.trips')).toBe('Trips & Rates')
    expect(result.current.t('nav.bookNow')).toBe('Book Now')
  })

  it('switches to Arabic and updates direction to RTL', () => {
    const { result } = renderHook(() => useI18n(), { wrapper })

    act(() => {
      result.current.setLang('ar')
    })

    expect(result.current.lang).toBe('ar')
    expect(result.current.isRtl).toBe(true)
    expect(result.current.t('nav.trips')).toBe('الرحلات والأسعار')
    expect(result.current.t('booking.sendRequest')).toBe('إرسال طلب الحجز')
    expect(result.current.t('hero.explore')).toBe('اكتشف سحر مصر مع')
  })

  it('falls back to key or english translation if key is missing', () => {
    const { result } = renderHook(() => useI18n(), { wrapper })
    expect(result.current.t('non.existent.key')).toBe('non.existent.key')
  })
})
