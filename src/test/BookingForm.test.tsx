import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import React from 'react'
import { BrowserRouter } from 'react-router-dom'
import BookingForm from '../components/BookingForm'
import { CurrencyProvider } from '../context/CurrencyContext'
import { I18nProvider } from '../context/I18nContext'

function renderBookingForm() {
  return render(
    <BrowserRouter>
      <CurrencyProvider>
        <I18nProvider>
          <BookingForm />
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
    expect(screen.getAllByText(/\$53 USD/i).length).toBeGreaterThanOrEqual(1)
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
})
