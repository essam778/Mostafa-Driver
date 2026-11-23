import { describe, it, expect, vi, beforeEach } from 'vitest'
import { translateRouteWithGemini } from '../lib/geminiTranslate'
import { supabase } from '../lib/supabase'

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn(),
    },
    functions: {
      invoke: vi.fn(),
    },
  },
}))

describe('translateRouteWithGemini', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns null if there is no active session token', async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValue({
      data: { session: null },
      error: null,
    } as any)

    const result = await translateRouteWithGemini({
      name: 'Luxor to Dendera Private Tour',
    })

    expect(result).toBeNull()
    expect(supabase.functions.invoke).not.toHaveBeenCalled()
  })

  it('returns null if edge function returns an error', async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValue({
      data: { session: { access_token: 'fake-jwt-token' } },
      error: null,
    } as any)

    vi.mocked(supabase.functions.invoke).mockResolvedValue({
      data: { ok: false, error: 'ai_translation_unavailable' },
      error: null,
    } as any)

    const result = await translateRouteWithGemini({
      name: 'Luxor to Dendera Private Tour',
    })

    expect(result).toBeNull()
  })

  it('returns formatted translations for all languages when edge function succeeds', async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValue({
      data: { session: { access_token: 'fake-jwt-token' } },
      error: null,
    } as any)

    const mockAiTranslations = {
      ar: {
        name: 'جولة خاصة من الأقصر إلى دندرة',
        description: 'جولة خاصة رائعة',
        badge: 'الأكثر طلباً',
        duration: '4 ساعات',
        distance: '75 كم',
        pickup: 'فندق الأقصر',
        dropoff: 'معبد دندرة',
      },
      de: {
        name: 'Luxor nach Dendera Privattour',
        description: 'Wunderbare Privattour',
        badge: 'Beliebte Route',
        duration: '4 Stunden',
        distance: '75 km',
        pickup: 'Luxor Hotel',
        dropoff: 'Dendera Tempel',
      },
      es: {
        name: 'Tour Privado de Luxor a Dendera',
        description: 'Maravilloso tour privado',
        badge: 'Ruta Popular',
        duration: '4 horas',
        distance: '75 km',
        pickup: 'Hotel en Luxor',
        dropoff: 'Templo de Dendera',
      },
      fr: {
        name: 'Visite Privée de Louxor à Dendérah',
        description: 'Magnifique visite privée',
        badge: 'Circuit Populaire',
        duration: '4 heures',
        distance: '75 km',
        pickup: 'Hôtel à Louxor',
        dropoff: 'Temple de Dendérah',
      },
      it: {
        name: 'Tour Privato da Luxor a Dendera',
        description: 'Meraviglioso tour privato',
        badge: 'Itinerario Popolare',
        duration: '4 ore',
        distance: '75 km',
        pickup: 'Hotel a Luxor',
        dropoff: 'Tempio di Dendera',
      },
      zh: {
        name: '卢克索至丹德拉私人包车之旅',
        description: '精彩的私人包车游览',
        badge: '热门路线',
        duration: '4 小时',
        distance: '75 公里',
        pickup: '卢克索酒店',
        dropoff: '丹德拉神庙',
      },
    }

    vi.mocked(supabase.functions.invoke).mockResolvedValue({
      data: { ok: true, translations: mockAiTranslations },
      error: null,
    } as any)

    const result = await translateRouteWithGemini({
      name: 'Luxor to Dendera Private Tour',
      description: 'Wonderful private tour to Dendera Hathor Temple.',
      pickup: 'Luxor Hotel',
      dropoff: 'Dendera Temple',
    })

    expect(result).not.toBeNull()
    expect(result?.ar?.title).toBe('جولة خاصة من الأقصر إلى دندرة')
    expect(result?.ar?.name).toBe('جولة خاصة من الأقصر إلى دندرة')
    expect(result?.de?.title).toBe('Luxor nach Dendera Privattour')
    expect(result?.zh?.title).toBe('卢克索至丹德拉私人包车之旅')
    expect(result?.ar?.highlights.length).toBe(4)
    expect(result?.en).toBeUndefined() // English is the source, other 6 languages translated
  })

  it('handles exceptions gracefully and returns null', async () => {
    vi.mocked(supabase.auth.getSession).mockRejectedValue(new Error('Network error'))

    const result = await translateRouteWithGemini({
      name: 'Luxor to Dendera Private Tour',
    })

    expect(result).toBeNull()
  })
})
