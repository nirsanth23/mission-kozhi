import React from 'react'
import { render, screen } from '@testing-library/react'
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

describe('Doctor Settings Component', () => {
  it('renders settings component and doctor profile details after loading', async () => {
    render(<Settings />)
    expect(screen.getByText('Settings')).toBeInTheDocument()
    
    // Wait for mock data to resolve and render
    const doctorName = await screen.findByDisplayValue('Dr. John Smith')
    expect(doctorName).toBeInTheDocument()
  })
})
