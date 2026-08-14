import React from 'react'
import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import Prescriptions from '../Prescriptions'

// Mock react-router-dom
vi.mock('react-router-dom', () => ({
  useSearchParams: () => [new URLSearchParams({ tab: 'pending' }), vi.fn()],
  Link: ({ children, to }) => <a href={to}>{children}</a>
}))

// Mock Context hooks relative to test file
vi.mock('../../context/PrescriptionContext.jsx', () => ({
  usePrescription: () => ({
    pendingPrescriptions: [],
    patientHistory: [],
    cancelPrescription: vi.fn()
  })
}))

vi.mock('../../context/MedicineContext.jsx', () => ({
  useMedicines: () => ({
    medicines: []
  })
}))

// Mock viewModels relative to test file
vi.mock('../../utils/prescriptionViewModels.js', () => ({
  getPrescriptionRows: vi.fn(() => [])
}))

// Mock sweetalert2
vi.mock('sweetalert2', () => ({
  default: {
    fire: vi.fn()
  }
}))

describe('Prescriptions Component', () => {
  it('renders prescriptions page container', () => {
    render(<Prescriptions />)
    expect(screen.getByText('Prescription list')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Search by patient, RX ID, doctor...')).toBeInTheDocument()
  })
})
