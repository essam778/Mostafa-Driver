import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import React from 'react'
import { BrowserRouter } from 'react-router-dom'
import BookingForm from '../components/BookingForm'
import { CurrencyProvider } from '../context/CurrencyContext'
import { I18nProvider } from '../context/I18nContext'
import { Destination } from '../lib/supabase'

const mockDestinations: Destination[] = [
  {
    id: 'dest-1',
    slug: 'valley-of-the-kings',
    name: 'Valley of the Kings',
    description: 'Explore royal tombs',
    est_price_egp: 1200,
    image_url: null,
  },
]

function renderBookingForm() {
  return render(
    <BrowserRouter>
      <CurrencyProvider>
        <I18nProvider>
          <BookingForm destinations={mockDestinations} />
        </I18nProvider>
      </CurrencyProvider>
    </BrowserRouter>
  )
}

describe('BookingForm Integration Component', () => {
  it('renders step 1 with trip details and counter controls', () => {
    renderBookingForm()

    expect(screen.getByText(/1\. Trip details/i)).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/e\.g\. Steigenberger Hotel/i)).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/e\.g\. Valley of the Kings/i)).toBeInTheDocument()
    expect(screen.getByText(/Travelers & Luggage/i)).toBeInTheDocument()
  })

  it('increments and decrements passengers within safe bounds [1, 6]', () => {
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

    // Decrement button should now be disabled at 1
    expect(decButton).toBeDisabled()
  })

  it('increments and decrements luggage bags within safe bounds [0, 10]', () => {
    renderBookingForm()

    // Default bags is 0
    expect(screen.getByText('0 Bags')).toBeInTheDocument()

    const decBagButton = screen.getByLabelText(/Decrease luggage/i)
    expect(decBagButton).toBeDisabled()

    const incBagButton = screen.getByLabelText(/Increase luggage/i)
    fireEvent.click(incBagButton)
    expect(screen.getByText('1 Bags')).toBeInTheDocument()
  })

  it('prevents step advancement when required fields are missing', async () => {
    renderBookingForm()

    const continueButton = screen.getByRole('button', { name: /Continue/i })
    fireEvent.click(continueButton)

    // Should show validation error (e.g., dropoff or date time)
    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument()
    })
  })
})
