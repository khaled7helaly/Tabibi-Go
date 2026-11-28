/**
 * src/pages/account/AccountSettingsPage.tsx
 * ------------------------------------------------------------------
 * Account settings for the signed-in staff member (any role, self only).
 * Today this is the change-password form: current password + new password +
 * confirmation against PATCH /api/v1/auth/change-password. The backend revokes
 * every other session on success, so the context swaps in the fresh token it
 * returns and this device stays signed in.
 *
 * There is intentionally no change-email and no reset for other staff here:
 * the backend has no endpoint for either.
 */

import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { notify } from '@/lib/notify'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/hooks/useAuth'

// Mirrors the backend rule (models/staffModel.js: at least 10 characters).
const MIN_PASSWORD_LENGTH = 10

export function AccountSettingsPage() {
  const { t } = useTranslation()
  const { user, changePassword } = useAuth()

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (busy) return

    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setFormError(t('account.tooShort'))
      return
    }
    if (newPassword !== confirmPassword) {
      setFormError(t('account.mismatch'))
      return
    }
    if (newPassword === currentPassword) {
      setFormError(t('account.sameAsCurrent'))
      return
    }

    setFormError(null)
    setBusy(true)
    try {
      await changePassword(currentPassword, newPassword, confirmPassword)
      notify.success(t('account.changed'))
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (error) {
      // The context throws an Error carrying the server's own message.
      notify.error(error instanceof Error ? error.message : t('account.changeError'))
    } finally {
      setBusy(false)
    }
  }

  const canSubmit =
    !busy && currentPassword.length > 0 && newPassword.length > 0 && confirmPassword.length > 0

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{t('account.title')}</h1>
        <p className="text-sm text-muted-foreground">{t('account.description')}</p>
      </div>

      {user && (
        <Card>
          <CardHeader>
            <CardTitle>{t('account.profileHeading')}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm font-medium">{user.name}</p>
            <p className="text-sm text-muted-foreground" dir="ltr">
              {user.email}
            </p>
            <p className="text-xs text-muted-foreground">{t(`roles.${user.role}`)}</p>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{t('account.passwordTitle')}</CardTitle>
          <CardDescription>{t('account.passwordBody')}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={(event) => void onSubmit(event)} className="max-w-md space-y-4">
            <div className="space-y-2">
              <Label htmlFor="account-current-password">{t('account.currentPassword')}</Label>
              <Input
                id="account-current-password"
                type="password"
                dir="ltr"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="account-new-password">{t('account.newPassword')}</Label>
              <Input
                id="account-new-password"
                type="password"
                dir="ltr"
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                aria-describedby="account-new-password-hint"
              />
              <p id="account-new-password-hint" className="text-xs text-muted-foreground">
                {t('account.passwordHint')}
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="account-confirm-password">{t('account.confirmPassword')}</Label>
              <Input
                id="account-confirm-password"
                type="password"
                dir="ltr"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
              />
            </div>

            {formError && (
              <p role="alert" className="text-sm text-destructive">
                {formError}
              </p>
            )}

            <Button type="submit" variant="positive" disabled={!canSubmit}>
              {busy ? t('common.working') : t('account.submit')}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
