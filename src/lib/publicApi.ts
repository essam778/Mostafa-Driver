import type { Destination, DriverProfile } from './types'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || ''
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

const defaultHeaders: HeadersInit = {
  apikey: SUPABASE_ANON_KEY,
  Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
  Accept: 'application/json',
}

export async function fetchDriverProfile(): Promise<DriverProfile | null> {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return null
  try {
    const url = `${SUPABASE_URL}/rest/v1/driver_profile?select=id,name,title,photo_url,bio,phone,experience_years,car_model,rating,reviews_count,is_available&limit=1`
    const res = await fetch(url, { headers: defaultHeaders })
    if (!res.ok) return null
    const data = await res.json()
    return Array.isArray(data) && data.length > 0 ? (data[0] as DriverProfile) : null
  } catch (err) {
    console.warn('[publicApi] fetchDriverProfile notice:', err)
    return null
  }
}

export async function fetchDestinations(): Promise<Destination[]> {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return []
  try {
    const url = `${SUPABASE_URL}/rest/v1/destinations?select=*&is_active=eq.true&order=sort_order.asc`
    const res = await fetch(url, { headers: defaultHeaders })
    if (!res.ok) throw new Error(`HTTP error ${res.status}`)
    const data = await res.json()
    return Array.isArray(data) ? (data as Destination[]) : []
  } catch (err) {
    console.warn('[publicApi] fetchDestinations notice:', err)
    throw err
  }
}

export async function fetchPhotos(prefix: 'fleet-photo-%' | 'tourist-photo-%'): Promise<
  Array<{ id?: string; url: string; tag: string; caption: string }>
> {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return []
  try {
    const pattern = prefix.replace('%', '*')
    const url = `${SUPABASE_URL}/rest/v1/destinations?select=id,name,badge,image_url,description&slug=ilike.${pattern}&is_active=eq.true&order=slug.desc`
    const res = await fetch(url, { headers: defaultHeaders })
    if (!res.ok) return []
    const data = await res.json()
    if (!Array.isArray(data)) return []
    return data
      .map((d: any) => ({
        id: d.id,
        url: d.image_url || '',
        tag: d.badge || (prefix.startsWith('fleet') ? 'Executive Fleet' : 'Happy Travelers'),
        caption: d.name || d.description || 'Submarina Trips',
      }))
      .filter((p) => p.url)
  } catch (err) {
    console.warn('[publicApi] fetchPhotos notice:', err)
    return []
  }
}

export async function fetchApprovedReviews(): Promise<any[]> {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return []
  try {
    const url = `${SUPABASE_URL}/rest/v1/reviews?select=id,guest_name,guest_country,guest_flag,trip_route,rating,review_text,is_verified,created_at&is_approved=eq.true&order=created_at.desc&limit=30`
    const res = await fetch(url, { headers: defaultHeaders })
    if (!res.ok) throw new Error(`HTTP error ${res.status}`)
    const data = await res.json()
    return Array.isArray(data) ? data : []
  } catch (err) {
    console.warn('[publicApi] fetchApprovedReviews notice:', err)
    throw err
  }
}
