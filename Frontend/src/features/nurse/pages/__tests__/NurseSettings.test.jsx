import React from 'react'
import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import NurseSettings from '../NurseSettings'

// Mock NurseProfileContext relative to test file
vi.mock('../../context/NurseProfileContext', () => ({
  useNurseProfile: () => ({
    profile: {
      id: 'N-101',
      name: 'Jane Doe',
      age: '30',
      phone: '1234567890',
      email: 'jane@hms.com',
      department: 'Ward A'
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

describe('NurseSettings Component', () => {
  it('renders internal nurse settings form fields', () => {
    render(<NurseSettings />)
    expect(screen.getByDisplayValue('Jane Doe')).toBeInTheDocument()
    expect(screen.getByDisplayValue('N-101')).toBeInTheDocument()
    expect(screen.getByDisplayValue('30')).toBeInTheDocument()
  })
})
