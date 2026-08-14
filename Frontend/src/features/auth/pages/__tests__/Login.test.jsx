import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import Login from '../Login'

// Mock react-router-dom
vi.mock('react-router-dom', () => ({
  useNavigate: () => vi.fn(),
}))

// Mock useHospitalLogo hook relative to the test file
vi.mock('../../../../hooks/useHospitalLogo', () => ({
  useHospitalLogo: () => ({ logo: 'mock-logo.png', name: 'Mock Hospital' }),
}))

// Mock authService login relative to the test file
vi.mock('../../services/authService', () => ({
  login: vi.fn(),
  ROLE_HOME: {
    admin: '/admin/dashboard',
  },
}))

describe('Login Component', () => {
  it('renders login form items', () => {
    render(<Login />)
    expect(screen.getByText('Welcome Back!')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Enter your username')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Enter your password')).toBeInTheDocument()
  })

  it('shows error messages on submit with empty fields', async () => {
    render(<Login />)
    const submitBtn = screen.getByRole('button', { name: /^login$/i })
    fireEvent.click(submitBtn)
    
    expect(screen.getByText('Username is required')).toBeInTheDocument()
    expect(screen.getByText('Password is required')).toBeInTheDocument()
  })
})
