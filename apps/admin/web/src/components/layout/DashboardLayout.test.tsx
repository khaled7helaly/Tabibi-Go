/**
 * src/components/layout/DashboardLayout.test.tsx
 * ------------------------------------------------------------------
 * Shell behaviour: skip link, focus management and the sign-out action.
 */

import { describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { renderWithAuth } from '@/test/utils'
import type { AuthContextValue } from '@/contexts/AuthContext.types'
import type { Staff } from '@/types/auth'

import { StaffProfilePage } from '@/features/profile/pages/StaffProfilePage'

import { DashboardLayout } from './DashboardLayout'

const owner: Staff = {
  id: 'staff-1',
  name: 'Khaled',
  email: 'khaled@tabibigo.com',
  role: 'owner',
  permissions: [],
  status: 'active',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  mfaEnabled: true,
}

function renderLayout(auth?: Partial<AuthContextValue>) {
  return renderWithAuth(
    <MemoryRouter>
      <Routes>
        <Route path="/" element={<DashboardLayout />}>
          <Route index element={<h1>Dashboard</h1>} />
        </Route>
      </Routes>
    </MemoryRouter>,
    { auth },
  )
}

describe('DashboardLayout', () => {
  it('exposes the skip link as the first focusable element, targeting the main region', async () => {
    const user = userEvent.setup()
    renderLayout()

    const skipLink = screen.getByRole('link', { name: /skip to main content/i })

    await user.tab()
    expect(skipLink).toHaveFocus()
    expect(skipLink).toHaveAttribute('href', '#main-content')

    const main = screen.getByRole('main')
    expect(main).toHaveAttribute('id', 'main-content')
    expect(main).toHaveAttribute('tabindex', '-1')
  })

  it('shows the signed-in staff member and their role label', () => {
    renderLayout({ user: owner, token: 'token' })

    expect(screen.getAllByText('Khaled')[0]).toBeInTheDocument()
    expect(screen.getAllByText('Owner')[0]).toBeInTheDocument()
  })

  it('opens the authenticated Staff Profile without remounting the dashboard shell', async () => {
    const user = userEvent.setup()
    renderWithAuth(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route element={<DashboardLayout />}>
            <Route index element={<h1>Dashboard</h1>} />
            <Route path="/profile" element={<StaffProfilePage />} />
          </Route>
        </Routes>
      </MemoryRouter>,
      { auth: { user: owner, token: 'token' } },
    )

    const sidebar = screen.getByRole('complementary', { name: 'Console navigation' })
    const header = screen.getByRole('banner')

    await user.click(screen.getByRole('button', { name: 'Account menu' }))
    await user.click(screen.getByRole('menuitem', { name: 'Profile' }))

    expect(screen.getByRole('heading', { name: 'Staff Profile' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: owner.name })).toBeInTheDocument()
    expect(screen.getByText(owner.email)).toBeInTheDocument()
    expect(screen.getByRole('complementary', { name: 'Console navigation' })).toBe(sidebar)
    expect(screen.getByRole('banner')).toBe(header)
  })

  it('calls logout when the sign-out button is activated', async () => {
    const user = userEvent.setup()
    const logout = vi.fn().mockResolvedValue(undefined)
    renderLayout({ user: owner, token: 'token', logout })

    await user.click(screen.getByRole('button', { name: /sign out/i }))

    expect(logout).toHaveBeenCalledTimes(1)
  })
})
