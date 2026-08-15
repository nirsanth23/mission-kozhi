import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import NurseSettings from '../NurseSettings'

// Mock NurseProfileContext relative to test file
vi.mock('../../context/NurseProfileContext', () => ({
  useNurseProfile: () => ({
    profile: {
      id: 'N-101',
      nurseId: 'N-101',
      name: 'Jane Doe',
      nic: '998877665v',
      dob: '1995-10-10',
      nurseCategory: 'General Nurse',
      phone: '1234567890',
      email: 'jane@hms.com',
      wardNumber: 'Ward A'
    },
    updateProfile: vi.fn(),
    assignmentType: 'NURSE'
  })
}))

// Mock NurseLayout relative to test file
vi.mock('../../component/layout/NurseLayout', () => ({
  default: ({ children }) => <div>{children}</div>
}))

// Mock nurseService relative to test file
vi.mock('../../../../services/nurseService', () => ({
  default: {
    put: vi.fn()
  }
}))

// Mock react-router-dom
vi.mock('react-router-dom', () => ({
  useNavigate: () => vi.fn()
}))

describe('NurseSettings Component', () => {
  it('renders internal nurse settings form fields', async () => {
    render(<NurseSettings />)
    
    // Wait for text data to render
    expect(screen.getAllByText('Jane Doe')[0]).toBeInTheDocument()
    expect(screen.getByText('jane@hms.com')).toBeInTheDocument()

    // Click Edit Profile
    const editButton = screen.getByText('Edit Profile')
    fireEvent.click(editButton)

    // Verify it is in inputs now
    expect(screen.getByDisplayValue('Jane Doe')).toBeInTheDocument()
    expect(screen.getAllByText(/N-101/)[0]).toBeInTheDocument()
    expect(screen.getAllByText(/998877665v/)[0]).toBeInTheDocument()
    expect(screen.getAllByText(/1995-10-10/)[0]).toBeInTheDocument()
  })
})
