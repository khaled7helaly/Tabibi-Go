/**
 * src/components/providers/ReasonDialog.tsx
 * ------------------------------------------------------------------
 * The rejection-reason dialog (application and document rejections): the API and
 * the provider-facing notification both need a reason of 5 to 500 characters.
 * The counter mirrors the server rule and the submit stays blocked until valid.
 */

import { useState } from 'react'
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
import { Textarea } from '@/components/ui/textarea'

export const REASON_MIN = 5
export const REASON_MAX = 500

export function ReasonDialog({
  open,
  onOpenChange,
  title,
  body,
  confirmLabel,
  busy = false,
  onConfirm,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  body: string
  confirmLabel: string
  busy?: boolean
  onConfirm: (reason: string) => void
}) {
  const { t } = useTranslation()
  const [reason, setReason] = useState('')

  // Clear the reason as the dialog opens (adjust-state-during-render, not an effect)
  const [wasOpen, setWasOpen] = useState(false)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setReason('')
  }

  const trimmed = reason.trim()
  const invalid = trimmed.length < REASON_MIN || trimmed.length > REASON_MAX

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{body}</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder={t('applications.reasonPlaceholder')}
            rows={4}
            maxLength={REASON_MAX}
            aria-invalid={reason.length > 0 && invalid}
          />
          <p className="text-xs text-muted-foreground">
            {t('applications.reasonHint', { min: REASON_MIN, max: REASON_MAX, count: trimmed.length })}
          </p>
        </div>
        <DialogFooter>
          <Button variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <Button variant="negative" disabled={busy || invalid} onClick={() => onConfirm(trimmed)}>
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
