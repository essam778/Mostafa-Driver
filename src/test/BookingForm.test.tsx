import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import React from 'react'
import { BrowserRouter } from 'react-router-dom'
import BookingForm from '../components/BookingForm'
import { CurrencyProvider } from '../context/CurrencyContext'
import { I18nProvider } from '../context/I18nContext'
import { buildTripCard } from '../lib/destinations'
import type { Destination } from '../lib/supabase'
import type { TripCard } from '../data/trips'

const { mockDestination, mockPerPersonDestination } = vi.hoisted(() => {
  const dest1 = {
    id: '00000000-0000-0000-0000-000000000001',
    slug: 'luxor-aswan',
    name: 'Luxor to Aswan Transfer',
    description: null,
    image_url: null,
    est_price_egp: null,
    pickup_default: 'Luxor hotel or airport',
    dropoff_default: 'Aswan hotel or cruise',
    category: 'intercity',
    price_usd: 53,
    roundtrip_price_usd: 85,
    luxury_price_usd: 65,
    luxury_roundtrip_price_usd: 105,
    hiace_price_usd: 65,
    hiace_roundtrip_price_usd: 105,
    per_person_price_usd: null,
    is_active: true,
    sort_order: 1,
  }

  const dest2 = {
    id: '00000000-0000-0000-0000-000000000002',
    slug: 'luxor-hot-air-balloon',
    name: 'Luxor Hot Air Balloon Experience',
    description: null,
    image_url: null,
    est_price_egp: null,
    pickup_default: 'Luxor hotel or Nile cruise',
    dropoff_default: 'Luxor hotel or Nile cruise',
    category: 'excursion',
    price_usd: null,
    roundtrip_price_usd: null,
    luxury_price_usd: null,
    luxury_roundtrip_price_usd: null,
    hiace_price_usd: null,
    hiace_roundtrip_price_usd: null,
    per_person_price_usd: 70,
    is_active: true,
    sort_order: 2,
  }

  return { mockDestination: dest1, mockPerPersonDestination: dest2 }
})

const mockTrip = buildTripCard(mockDestination as Destination)
const mockPerPersonTrip = buildTripCard(mockPerPersonDestination as Destination)
const mockPromoTrip = buildTripCard({
  ...mockDestination,
  price_usd: 90,
  roundtrip_price_usd: 180,
  luxury_price_usd: 120,
  luxury_roundtrip_price_usd: 225,
  hiace_price_usd: 150,
  hiace_roundtrip_price_usd: 270,
  discount_percent: 10,
  discount_badge: 'Hot Deal',
} as Destination)

vi.mock('../lib/supabase', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/supabase')>()
  return {
    ...actual,
    supabase: {
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: null }),
        onAuthStateChange: vi.fn().mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } }),
      },
      from: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            order: vi.fn().mockResolvedValue({
              data: [mockDestination, mockPerPersonDestination],
              error: null,
            }),
          }),
        }),
      }),
      rpc: vi.fn().mockResolvedValue({ data: { id: 'booking-123', public_token: 'tok-abc' }, error: null }),
    },
  }
})

function renderBookingForm(trip: TripCard = mockTrip) {
  return render(
    <BrowserRouter>
      <CurrencyProvider>
        <I18nProvider>
          <BookingForm selectedTrip={trip} />
        </I18nProvider>
      </CurrencyProvider>
    </BrowserRouter>
  )
}

describe('BookingForm Integration Component', () => {
  it('renders step 1 with trip selection, vehicle options and USD price', () => {
    renderBookingForm()

    expect(screen.getByText(/1\. Trip & Vehicle/i)).toBeInTheDocument()
    expect(screen.getAllByText(/Sedan/i).length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText(/Travelers/i)).toBeInTheDocument()
    expect(screen.getByText(/Luggage/i)).toBeInTheDocument()
    expect(screen.getAllByText(/\$53/i).length).toBeGreaterThanOrEqual(1)
  })

  it('updates the promo anchor with vehicle and trip type while retaining the actual price', () => {
    renderBookingForm(mockPromoTrip)

    expect(screen.getByText('$90')).toBeInTheDocument()
    expect(screen.getByText('$100').tagName).toBe('DEL')
    expect(screen.getByText('$90').tagName).not.toBe('DEL')
    expect(screen.getByText('Hot Deal')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Luxury VIP/i }))
    expect(screen.getAllByText('$120').length).toBeGreaterThan(0)
    expect(screen.getByText('$133')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Round-Trip/i }))
    expect(screen.getAllByText('$225').length).toBeGreaterThan(0)
    expect(screen.getByText('$250')).toBeInTheDocument()
  })

  it('increments and decrements passengers', () => {
    renderBookingForm()

    // Default passengers is 2
    expect(screen.getByText('2 Guests')).toBeInTheDocument()

    // Increase
    const incButton = screen.getByLabelText(/Increase passengers/i)
    fireEvent.click(incButton)
    expect(screen.getByText('3 Guests')).toBeInTheDocument()

    // Decrease
    const decButton = screen.getByLabelText(/Decrease passengers/i)
    fireEvent.click(decButton)
    fireEvent.click(decButton)
    expect(screen.getByText('1 Guests')).toBeInTheDocument()
  })

  it('blocks Sedan and Luxury above capacity and offers a HiAce switch', () => {
    const { container } = renderBookingForm()

    const increasePassengers = screen.getByLabelText(/Increase passengers/i)
    fireEvent.click(increasePassengers)
    fireEvent.click(increasePassengers)

    expect(screen.getByRole('alert')).toHaveTextContent(/accommodate up to 3 passengers/i)
    expect(screen.getByRole('button', { name: /Private Sedan/i })).toBeDisabled()
    expect(screen.getByRole('button', { name: /Luxury VIP/i })).toBeDisabled()

    const futurePickup = new Date(Date.now() + 60 * 60 * 1000)
    const localPickup = new Date(
      futurePickup.getTime() - futurePickup.getTimezoneOffset() * 60_000
    )
      .toISOString()
      .slice(0, 16)
    const pickupTime = container.querySelector<HTMLInputElement>('input[type="datetime-local"]')
    if (!pickupTime) throw new Error('Pickup date input was not rendered')
    fireEvent.change(pickupTime, {
      target: { value: localPickup },
    })
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }))
    expect(screen.getByText(/Selected vehicle accommodates up to 3 passengers/i)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Switch to Toyota HiAce/i }))

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('increments and decrements luggage bags', () => {
    renderBookingForm()

    const incBagButton = screen.getByLabelText(/Increase luggage/i)
    fireEvent.click(incBagButton)
    expect(screen.getByText('2 Bags')).toBeInTheDocument()

    const decBagButton = screen.getByLabelText(/Decrease luggage/i)
    fireEvent.click(decBagButton)
    expect(screen.getByText('1 Bags')).toBeInTheDocument()
  })

  it('shows validation error when proceeding without selecting date and time', () => {
    renderBookingForm()

    const continueButton = screen.getByRole('button', { name: /Continue/i })
    fireEvent.click(continueButton)

    expect(screen.getByText(/Please choose a pickup date and time/i)).toBeInTheDocument()
  })

  it('correctly handles per-person routes with price calculated per passenger', () => {
    renderBookingForm(mockPerPersonTrip)

    expect(screen.getByText(/Per-Person Excursion Rate/i)).toBeInTheDocument()
    // Default passengers = 2, rate = $70, total = $140
    expect(screen.getByText('$140')).toBeInTheDocument()

    // Increase passengers to 3 -> total = $210
    const incButton = screen.getByLabelText(/Increase passengers/i)
    fireEvent.click(incButton)
    expect(screen.getByText('$210')).toBeInTheDocument()
  })

  it('displays Free Wi-Fi badge exclusively for Luxury vehicle tier', () => {
    renderBookingForm()

    // Free Wi-Fi badge should be present in the Luxury vehicle selector
    const wifiBadges = screen.getAllByText('Free Wi-Fi')
    expect(wifiBadges.length).toBe(1)

    // The Luxury vehicle option button should contain Free Wi-Fi
    const luxuryTitle = screen.getByText(/Luxury VIP/i)
    const luxuryButton = luxuryTitle.closest('button')
    expect(luxuryButton).toBeInTheDocument()
    expect(luxuryButton).toHaveTextContent('Free Wi-Fi')

    // Sedan and HiAce buttons must NOT contain Free Wi-Fi
    const sedanTitle = screen.getByText(/Private Sedan/i)
    const sedanButton = sedanTitle.closest('button')
    expect(sedanButton).toBeInTheDocument()
    expect(sedanButton).not.toHaveTextContent('Free Wi-Fi')

    const hiaceTitle = screen.getByText(/HiAce Van/i)
    const hiaceButton = hiaceTitle.closest('button')
    expect(hiaceButton).toBeInTheDocument()
    expect(hiaceButton).not.toHaveTextContent('Free Wi-Fi')
  })
})
