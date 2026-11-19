import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import React from 'react'
import CurrencySwitcher from '../components/CurrencySwitcher'
import { CurrencyProvider } from '../context/CurrencyContext'

describe('CurrencySwitcher Component (Removed per client instruction)', () => {
  it('does not render currency converter coins as USD is the sole currency', () => {
    const { container } = render(
      <CurrencyProvider>
        <CurrencySwitcher />
      </CurrencyProvider>
    )

    // Component returns null
    expect(container.firstChild).toBeNull()
  })
})
