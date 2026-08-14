import React from 'react'
import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import LabSettings from '../LabSettings'

// Mock react-router-dom
vi.mock('react-router-dom', () => ({
  useNavigate: () => vi.fn(),
  Link: ({ children, to }) => <a href={to}>{children}</a>,
  NavLink: ({ children, to }) => <a href={to}>{children}</a>
}))

// Mock labService relative to test file
vi.mock('../../services/labService', () => ({
  getLabProfile: vi.fn(() => Promise.resolve({ name: 'Tech Alice', phone: '111', email: 'alice@lab.com', assignedLab: 'Pathology' })),
  updateLabProfile: vi.fn(),
  getMySignature: vi.fn(() => Promise.resolve({ signatureUrl: '' })),
  uploadSignature: vi.fn(),
  getLabDashboardStats: vi.fn(() => Promise.resolve({ completed: 10, inProgress: 2, pending: 5 }))
}))

// Mock authService relative to test file
vi.mock('../../../auth/services/authService', () => ({
  changePassword: vi.fn(),
  logout: vi.fn()
}))

// Mock Navbar & Sidebar relative to test file
vi.mock('../../components/Navbar', () => ({ default: () => <div>Navbar</div> }))
vi.mock('../../components/Sidebar', () => ({ default: () => <div>Sidebar</div> }))

// Mock SignatureCanvas
vi.mock('react-signature-canvas', () => ({
  default: React.forwardRef((props, ref) => <div data-testid="sig-canvas">Signature Canvas</div>)
}))

// Mock SweetAlert2
vi.mock('sweetalert2', () => ({
  default: {
    fire: vi.fn()
  }
}))

describe('LabSettings Component', () => {
  it('renders settings layout tabs', async () => {
    render(<LabSettings />)
    expect(screen.getByText('Navbar')).toBeInTheDocument()
    expect(screen.getByText('Sidebar')).toBeInTheDocument()
  })
})
