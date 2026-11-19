import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL || '',
  import.meta.env.VITE_SUPABASE_ANON_KEY || ''
)

export type Destination = {
  id: string
  slug: string
  name: string
  description: string | null
  image_url: string | null
  est_price_egp: number | null
  pickup_default?: string | null
  dropoff_default?: string | null
  duration?: string | null
  distance?: string | null
  highlights?: string[] | null
  badge?: string | null
  is_active?: boolean
  sort_order?: number
}

const ENV_DRIVER_PHONE = (import.meta.env.VITE_DRIVER_PHONE as string | undefined)?.trim() ?? ''

export function resolveDriverPhone(profilePhone?: string | null): string {
  const fromProfile = (profilePhone ?? '').replace(/\D/g, '')
  return fromProfile || ENV_DRIVER_PHONE.replace(/\D/g, '')
}

export type DriverProfile = {
  id: string
  name: string
  title: string
  photo_url: string
  bio: string
  phone: string
  experience_years: number
  car_model: string
  rating: number
  reviews_count: number
  is_available: boolean
  updated_at?: string
}

export type Booking = {
  id: string
  public_token?: string
  user_id?: string | null
  guest_name: string
  guest_phone: string
  guest_email: string | null
  pickup_location: string
  dropoff_location: string
  pickup_at: string
  passengers: number
  passengers_count?: number
  bags: number
  luggage_count?: number
  vehicle_type?: string | null
  est_price_usd?: number | null
  final_price_usd?: number | null
  notes: string | null
  est_price_egp: number | null
  final_price_egp: number | null
  status: 'pending' | 'approved' | 'rejected' | 'cancelled'
  driver_note: string | null
  created_at?: string
}
