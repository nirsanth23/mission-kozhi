import React from 'react'
import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import Assets from '../Assets'

// Mock adminService relative to test file
vi.mock('../../../../services/adminService', () => ({
  getAllAssets: vi.fn(() => Promise.resolve([])),
  createAsset: vi.fn(),
  updateAsset: vi.fn(),
  deleteAsset: vi.fn()
}))

// Mock components relative to test file
vi.mock('../../../pharmacist/components/ConfirmDisposalModal.jsx', () => ({
  default: () => <div>Confirm Disposal Modal</div>
}))

vi.mock('../../components/AdminConfirmModal', () => ({
  default: () => <div>Admin Confirm Modal</div>
}))

// Mock sweetalert2
vi.mock('sweetalert2', () => ({
  default: {
    fire: vi.fn()
  }
}))

describe('Assets Component', () => {
  it('renders assets inventory headers and navigation tabs', () => {
    render(<Assets />)
    expect(screen.getByText('Assets Management')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Search asset serial, location...')).toBeInTheDocument()
  })
})
