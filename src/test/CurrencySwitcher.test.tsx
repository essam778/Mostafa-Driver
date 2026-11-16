import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import React from 'react'
import CurrencySwitcher from '../components/CurrencySwitcher'
import { CurrencyProvider } from '../context/CurrencyContext'

describe('CurrencySwitcher Component', () => {
  it('renders all currency options (EGP, USD, EUR, GBP)', () => {
    render(
      <CurrencyProvider>
        <CurrencySwitcher />
      </CurrencyProvider>
    )

    expect(screen.getByText('EGP')).toBeInTheDocument()
    expect(screen.getByText('USD')).toBeInTheDocument()
    expect(screen.getByText('EUR')).toBeInTheDocument()
    expect(screen.getByText('GBP')).toBeInTheDocument()
  })

  it('allows clicking another currency', () => {
    render(
      <CurrencyProvider>
        <CurrencySwitcher />
      </CurrencyProvider>
    )

    const usdBtn = screen.getByText('USD')
    fireEvent.click(usdBtn)
    expect(usdBtn).toBeInTheDocument()
  })
})
