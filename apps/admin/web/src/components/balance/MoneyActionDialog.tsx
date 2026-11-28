/**
 * src/components/balance/MoneyActionDialog.tsx
 * ------------------------------------------------------------------
 * The shell of every money-moving action (adjustment, top-up record, direct
 * record, commission change). Those routes re-authenticate on the server, so
 * the dialog always collects the staff member's current password; the extra
 * fields of the action (amount, reason, ...) come in as children and the
 * parent decides when the form is valid.
 */

import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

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

export function MoneyActionDialog({
  open,
  onOpenChange,
  title,
  body,
  confirmLabel,
  busy = false,
  valid,
  onConfirm,
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  body: string
  confirmLabel: string
  busy?: boolean
  /** true when the parent's fields (amount, reason, ...) are complete */
  valid: boolean
  onConfirm: (currentPassword: string) => void
  children: ReactNode
}) {
  const { t } = useTranslation()
  const [password, setPassword] = useState('')

  // Clear the password as the dialog opens (adjust-state-during-render, not an effect)
  const [wasOpen, setWasOpen] = useState(false)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setPassword('')
  }

  const canSubmit = valid && password.length > 0 && !busy

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{body}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {children}
          <div className="space-y-2">
            <Label htmlFor="money-password">{t('balance.passwordLabel')}</Label>
            <Input
              id="money-password"
              type="password"
              dir="ltr"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            {t('common.cancel')}
          </Button>
          <Button variant="positive" onClick={() => onConfirm(password)} disabled={!canSubmit}>
            {busy ? t('common.working') : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
