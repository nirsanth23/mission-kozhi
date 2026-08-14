import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import PatientLogin from '../PatientLogin'

// Mock react-router-dom
vi.mock('react-router-dom', () => ({
  useNavigate: () => vi.fn(),
  useLocation: () => ({
    state: null
  })
}))

// Mock useHospitalLogo hook relative to the test file
vi.mock('../../../../hooks/useHospitalLogo', () => ({
  useHospitalLogo: () => ({ logo: 'mock-logo.png', name: 'Mock Hospital' }),
}))

describe('PatientLogin Component', () => {
  it('renders patient login form items', () => {
    render(<PatientLogin />)
    expect(screen.getByText(/Welcome back!/i)).toBeInTheDocument()
    expect(screen.getByPlaceholderText('e.g. Johnathan Doe or JOH12345')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Enter your password')).toBeInTheDocument()
  })

  it('shows error messages on submit with empty fields', async () => {
    render(<PatientLogin />)
    const submitBtn = screen.getByRole('button', { name: /^login$/i })
    fireEvent.click(submitBtn)
    
    expect(screen.getByText('Email is required')).toBeInTheDocument()
    expect(screen.getByText('Password is required')).toBeInTheDocument()
  })
})
