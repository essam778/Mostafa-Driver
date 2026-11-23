import { supabase } from './supabase'

export interface RouteTranslationInput {
  name: string
  description?: string
  badge?: string
  duration?: string
  distance?: string
  pickup?: string
  dropoff?: string
}

export async function translateRouteWithGemini(
  routeData: RouteTranslationInput
): Promise<Record<string, any> | null> {
  try {
    const { data: sessionData } = await supabase.auth.getSession()
    const token = sessionData?.session?.access_token
    if (!token) {
      console.warn('[translateRouteWithGemini] No active session token found')
      return null
    }

    const { data, error } = await supabase.functions.invoke('translate-route', {
      body: {
        name: routeData.name,
        description: routeData.description || '',
        badge: routeData.badge || '',
        duration: routeData.duration || '',
        distance: routeData.distance || '',
        pickup: routeData.pickup || '',
        dropoff: routeData.dropoff || '',
      },
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })

    if (error || !data?.ok || !data?.translations) {
      console.warn('[translateRouteWithGemini] Edge function returned error:', error || data?.error)
      return null
    }

    const translations: Record<string, any> = {}
    for (const [lang, tData] of Object.entries(data.translations as Record<string, any>)) {
      translations[lang] = {
        ...tData,
        title: tData.name || routeData.name,
        highlights: [
          lang === 'ar' ? 'استقبال VIP مجاني' : 'Complimentary Meet & Greet',
          lang === 'ar' ? 'تكييف قوي ومياه مثلجة' : 'Freezing air conditioning & chilled water',
          lang === 'ar' ? 'سائق سياحي مرخص ومحترف' : 'Licensed executive tourism chauffeur',
          lang === 'ar' ? 'بدون أي عربون مسبق' : 'Zero advance deposit needed',
        ],
      }
    }
    return translations
  } catch (err) {
    console.warn('[translateRouteWithGemini] Exception during translation invoke:', err)
    return null
  }
}
