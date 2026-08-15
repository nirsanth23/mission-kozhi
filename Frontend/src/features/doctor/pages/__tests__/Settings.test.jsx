import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import Settings from '../Settings'

// Mock doctorProfileApi relative to test file
vi.mock('../../api/doctorProfileApi', () => ({
  getDoctorProfile: vi.fn(() => Promise.resolve({
    fullName: 'Dr. John Smith',
    phoneNumber: '555-5555',
    emailAddress: 'john.smith@hms.com',
    specialization: 'Cardiology',
    profilePicture: ''
  })),
  updateDoctorProfile: vi.fn()
}))

// Mock react-router-dom
vi.mock('react-router-dom', () => ({
  useNavigate: () => vi.fn()
}))

describe('Doctor Settings Component', () => {
  it('renders settings component and doctor profile details after loading', async () => {
    render(<Settings />)
    expect(screen.getAllByText('Settings')[0]).toBeInTheDocument()
    
    // Wait for mock data to resolve and render as text first
    const textElement = await screen.findByText('john.smith@hms.com')
    expect(textElement).toBeInTheDocument()

    // Click Edit Profile to enter edit mode
    const editButton = screen.getByText('Edit Profile')
    fireEvent.click(editButton)

    // Verify it is in inputs now
    const doctorNameInput = await screen.findByDisplayValue('Dr. John Smith')
    expect(doctorNameInput).toBeInTheDocument()
  })
})
