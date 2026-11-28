/**
 * src/components/services/RevokeAccessDialog.tsx
 * ------------------------------------------------------------------
 * The revoke dialog of a service access. Revoke is owner/super-admin only and
 * the route re-authenticates (middlewares/authorize.js reauthenticate): the
 * body needs the revocation reason (5 to 500 characters, the provider reads
 * it) AND the staff member's current password.
 */

import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { REASON_MAX, REASON_MIN } from '@/components/providers/ReasonDialog'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

export function RevokeAccessDialog({
  open,
  onOpenChange,
  busy = false,
  onConfirm,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  busy?: boolean
  onConfirm: (reason: string, currentPassword: string) => void
}) {
  const { t } = useTranslation()
  const [reason, setReason] = useState('')
  const [password, setPassword] = useState('')

  // Clear both fields as the dialog opens (adjust-state-during-render, not an effect)
  const [wasOpen, setWasOpen] = useState(false)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setReason('')
      setPassword('')
    }
  }

  const trimmed = reason.trim()
  const invalid = trimmed.length < REASON_MIN || trimmed.length > REASON_MAX || password.length === 0

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('serviceAccess.revokeTitle')}</DialogTitle>
          <DialogDescription>{t('serviceAccess.revokeBody')}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Textarea
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder={t('serviceAccess.revokeReasonPlaceholder')}
              rows={4}
              maxLength={REASON_MAX}
              aria-invalid={reason.length > 0 && (trimmed.length < REASON_MIN || trimmed.length > REASON_MAX)}
              aria-label={t('serviceAccess.revokeReasonLabel')}
            />
            <p className="text-xs text-muted-foreground">
              {t('applications.reasonHint', { min: REASON_MIN, max: REASON_MAX, count: trimmed.length })}
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="revoke-password">{t('serviceAccess.passwordLabel')}</Label>
            <Input
              id="revoke-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              dir="ltr"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <Button variant="negative" disabled={busy || invalid} onClick={() => onConfirm(trimmed, password)}>
            {t('serviceAccess.revoke')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
