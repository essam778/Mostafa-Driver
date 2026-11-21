import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mapCountryToLanguage, getBrowserLanguage, detectGeoLanguage } from '../lib/geo'

describe('Geo-Routing & Country Language Mapping', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  describe('mapCountryToLanguage', () => {
    it('maps French-speaking countries to fr: FR, BE, MC', () => {
      expect(mapCountryToLanguage('FR')).toBe('fr')
      expect(mapCountryToLanguage('be')).toBe('fr')
      expect(mapCountryToLanguage('MC')).toBe('fr')
    })

    it('maps German-speaking countries to de: DE, AT, CH', () => {
      expect(mapCountryToLanguage('DE')).toBe('de')
      expect(mapCountryToLanguage('at')).toBe('de')
      expect(mapCountryToLanguage('CH')).toBe('de')
    })

    it('maps Italy to it: IT', () => {
      expect(mapCountryToLanguage('IT')).toBe('it')
      expect(mapCountryToLanguage('it')).toBe('it')
    })

    it('maps Spanish-speaking countries to es: ES, MX, AR, CO', () => {
      expect(mapCountryToLanguage('ES')).toBe('es')
      expect(mapCountryToLanguage('MX')).toBe('es')
      expect(mapCountryToLanguage('AR')).toBe('es')
      expect(mapCountryToLanguage('CO')).toBe('es')
    })

    it('maps Chinese-speaking countries to zh: CN, TW, HK, SG', () => {
      expect(mapCountryToLanguage('CN')).toBe('zh')
      expect(mapCountryToLanguage('TW')).toBe('zh')
      expect(mapCountryToLanguage('HK')).toBe('zh')
      expect(mapCountryToLanguage('SG')).toBe('zh')
    })

    it('maps Arabic-speaking countries to ar: EG, SA, AE, KW, QA, JO', () => {
      expect(mapCountryToLanguage('EG')).toBe('ar')
      expect(mapCountryToLanguage('SA')).toBe('ar')
      expect(mapCountryToLanguage('AE')).toBe('ar')
      expect(mapCountryToLanguage('KW')).toBe('ar')
      expect(mapCountryToLanguage('QA')).toBe('ar')
      expect(mapCountryToLanguage('JO')).toBe('ar')
    })

    it('maps English and all other international countries to en: US, GB, JP, BR', () => {
      expect(mapCountryToLanguage('US')).toBe('en')
      expect(mapCountryToLanguage('GB')).toBe('en')
      expect(mapCountryToLanguage('JP')).toBe('en')
      expect(mapCountryToLanguage('BR')).toBe('en')
      expect(mapCountryToLanguage(null)).toBeNull()
      expect(mapCountryToLanguage(undefined)).toBeNull()
      expect(mapCountryToLanguage('')).toBeNull()
    })
  })

  describe('getBrowserLanguage fallback', () => {
    it('detects language prefixes from navigator.language', () => {
      vi.spyOn(navigator, 'language', 'get').mockReturnValue('fr-FR')
      expect(getBrowserLanguage()).toBe('fr')

      vi.spyOn(navigator, 'language', 'get').mockReturnValue('de-AT')
      expect(getBrowserLanguage()).toBe('de')

      vi.spyOn(navigator, 'language', 'get').mockReturnValue('it-IT')
      expect(getBrowserLanguage()).toBe('it')

      vi.spyOn(navigator, 'language', 'get').mockReturnValue('es-ES')
      expect(getBrowserLanguage()).toBe('es')

      vi.spyOn(navigator, 'language', 'get').mockReturnValue('zh-CN')
      expect(getBrowserLanguage()).toBe('zh')

      vi.spyOn(navigator, 'language', 'get').mockReturnValue('ar-EG')
      expect(getBrowserLanguage()).toBe('ar')

      vi.spyOn(navigator, 'language', 'get').mockReturnValue('en-US')
      expect(getBrowserLanguage()).toBe('en')

      vi.spyOn(navigator, 'language', 'get').mockReturnValue('ru-RU')
      expect(getBrowserLanguage()).toBe('en')
    })
  })

  describe('detectGeoLanguage', () => {
    it('returns mapped country language when /api/geo responds successfully', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ country: 'FR' }),
      } as unknown as Response)
      vi.stubGlobal('fetch', mockFetch)

      const result = await detectGeoLanguage()
      expect(result).toBe('fr')
    })

    it('returns mapped Arabic language for Egypt visitors', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ country: 'EG' }),
      } as unknown as Response)
      vi.stubGlobal('fetch', mockFetch)

      const result = await detectGeoLanguage()
      expect(result).toBe('ar')
    })

    it('maps US and international visitors to en', async () => {
      vi.spyOn(navigator, 'language', 'get').mockReturnValue('ar-EG')
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ country: 'US' }),
      } as unknown as Response)
      vi.stubGlobal('fetch', mockFetch)

      const result = await detectGeoLanguage()
      expect(result).toBe('en')
    })

    it('falls back to browser language if country could not be detected from /api/geo', async () => {
      vi.spyOn(navigator, 'language', 'get').mockReturnValue('it-IT')
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ country: '' }),
      } as unknown as Response)
      vi.stubGlobal('fetch', mockFetch)

      const result = await detectGeoLanguage()
      expect(result).toBe('it')
    })

    it('falls back gracefully to browser language when fetch throws or times out', async () => {
      vi.spyOn(navigator, 'language', 'get').mockReturnValue('de-DE')
      const mockFetch = vi.fn().mockRejectedValue(new Error('Network error'))
      vi.stubGlobal('fetch', mockFetch)

      const result = await detectGeoLanguage()
      expect(result).toBe('de')
    })
  })
})
