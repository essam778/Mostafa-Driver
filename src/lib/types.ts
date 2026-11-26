export type Destination = {
  id: string
  slug: string
  name: string
  description: string | null
  image_url: string | null
  est_price_egp: number | null
  price_usd?: number | null
  luxury_price_usd?: number | null
  luxury_roundtrip_price_usd?: number | null
  hiace_price_usd?: number | null
  hiace_roundtrip_price_usd?: number | null
  roundtrip_price_usd?: number | null
  per_person_price_usd?: number | null
  original_price_usd?: number | null
  discount_percent?: number | null
  discount_badge?: string | null
  allow_roundtrip?: boolean | null
  pickup_default?: string | null
  dropoff_default?: string | null
  duration?: string | null
  distance?: string | null
  highlights?: string[] | null
  badge?: string | null
  category?: string | null
  tag?: string | null
  is_active?: boolean
  sort_order?: number
  translations?: any
}

import { APP_CONFIG } from './config'

export function cleanPhone(value?: string | null): string {
  return (value ?? '').replace(/\D/g, '')
}

const ENV_DRIVER_PHONE = (import.meta.env.VITE_DRIVER_PHONE as string | undefined)?.trim() ?? ''

export function resolveDriverPhone(profilePhone?: string | null): string {
  const fromProfile = cleanPhone(profilePhone)
  return fromProfile || cleanPhone(ENV_DRIVER_PHONE) || APP_CONFIG.driverPhone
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
  notified_at?: string | null
  cancel_notified_at?: string | null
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
  trip_type?: string | null
  price_usd?: number | null
  est_price_usd?: number | null
  final_price_usd?: number | null
  notes: string | null
  est_price_egp: number | null
  final_price_egp: number | null
  status: 'pending' | 'approved' | 'rejected' | 'cancelled'
  driver_note: string | null
  created_at?: string
}
