import React from 'react'
import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import DoctorSchedule from '../DoctorSchedule'

// Mock receptionistService
vi.mock('../services/receptionistService', () => ({
  getAuthHeaders: vi.fn(() => ({})),
}))

describe('DoctorSchedule Component', () => {
  it('renders doctors schedule page header', () => {
    render(<DoctorSchedule />)
    expect(screen.getByText('Doctor Schedule')).toBeInTheDocument()
  })
})
