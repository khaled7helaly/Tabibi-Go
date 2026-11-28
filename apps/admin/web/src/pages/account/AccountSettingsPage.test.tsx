/**
 * src/pages/account/AccountSettingsPage.test.tsx
 * ------------------------------------------------------------------
 * Interaction checks for the change-password form: client-side rules, the call
 * to the context, and clearing after success.
 */

import { describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { renderWithAuth } from '@/test/utils'

import { AccountSettingsPage } from './AccountSettingsPage'

async function fillForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Current password'), 'old-password-1')
  await user.type(screen.getByLabelText('New password'), 'new-password-2')
  await user.type(screen.getByLabelText('Confirm new password'), 'new-password-2')
}

describe('AccountSettingsPage', () => {
  it('submits current, new and confirmation to changePassword and clears the form', async () => {
    const user = userEvent.setup()
    const changePassword = vi.fn().mockResolvedValue(undefined)
    renderWithAuth(<AccountSettingsPage />, { auth: { changePassword } })

    await fillForm(user)
    await user.click(screen.getByRole('button', { name: 'Change password' }))

    await waitFor(() =>
      expect(changePassword).toHaveBeenCalledWith('old-password-1', 'new-password-2', 'new-password-2'),
    )
    await waitFor(() => expect(screen.getByLabelText('Current password')).toHaveValue(''))
  })

  it('blocks a confirmation that does not match the new password', async () => {
    const user = userEvent.setup()
    const changePassword = vi.fn().mockResolvedValue(undefined)
    renderWithAuth(<AccountSettingsPage />, { auth: { changePassword } })

    await user.type(screen.getByLabelText('Current password'), 'old-password-1')
    await user.type(screen.getByLabelText('New password'), 'new-password-2')
    await user.type(screen.getByLabelText('Confirm new password'), 'different-3')
    await user.click(screen.getByRole('button', { name: 'Change password' }))

    expect(screen.getByRole('alert')).toHaveTextContent('does not match')
    expect(changePassword).not.toHaveBeenCalled()
  })

  it('blocks a new password shorter than 10 characters', async () => {
    const user = userEvent.setup()
    const changePassword = vi.fn().mockResolvedValue(undefined)
    renderWithAuth(<AccountSettingsPage />, { auth: { changePassword } })

    await user.type(screen.getByLabelText('Current password'), 'old-password-1')
    await user.type(screen.getByLabelText('New password'), 'short')
    await user.type(screen.getByLabelText('Confirm new password'), 'short')
    await user.click(screen.getByRole('button', { name: 'Change password' }))

    expect(screen.getByRole('alert')).toHaveTextContent('at least 10 characters')
    expect(changePassword).not.toHaveBeenCalled()
  })
})
