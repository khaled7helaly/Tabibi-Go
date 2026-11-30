/**
 * src/features/finance/components/RejectTopupDialog.tsx
 * ------------------------------------------------------------------
 * Dialog for rejecting a pending bank top-up (5–500 char reason).
 */

import * as React from 'react'
import { Loader2, AlertTriangle, Info, XCircle } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { toast } from 'sonner'

interface RejectTopupDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  topup: { id: string; providerName: string } | null
  onSubmit: (data: { id: string; reason: string }) => Promise<boolean> | void
  isPending: boolean
}

export function RejectTopupDialog({ open, onOpenChange, topup, onSubmit, isPending }: RejectTopupDialogProps) {
  if (!topup) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <RejectTopupDialogBody
          key={topup.id}
          topup={topup}
          onSubmit={onSubmit}
          onClose={() => onOpenChange(false)}
          isPending={isPending}
        />
      )}
    </Dialog>
  )
}

function RejectTopupDialogBody({
  topup,
  onSubmit,
  onClose,
  isPending,
}: {
  topup: { id: string; providerName: string }
  onSubmit: (data: { id: string; reason: string }) => Promise<boolean> | void
  onClose: () => void
  isPending: boolean
}) {
  const [reason, setReason] = React.useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const cleanReason = reason.trim()
    if (cleanReason.length < 5 || cleanReason.length > 500) {
      toast.error('Rejection reason must be 5 to 500 characters')
      return
    }

    const ok = await onSubmit({
      id: topup.id,
      reason: cleanReason,
    })
    if (ok) {
      onClose()
    }
  }

  return (
    <DialogContent className="max-w-md">
      <DialogHeader>
        <DialogTitle>Reject Top-up</DialogTitle>
        <DialogDescription>
          Reject the pending top-up for <strong>{topup.providerName || 'Provider'}</strong>
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Alert variant="outline" className="mb-0">
          <Info className="h-4 w-4" />
          <AlertDescription className="text-sm">
            Provider: <strong>{topup.providerName || '—'}</strong> (ID: {topup.id.slice(-8)})
          </AlertDescription>
        </Alert>

        <div className="space-y-2">
          <Label htmlFor="reject-reason">Rejection Reason * (5–500 chars)</Label>
          <Textarea
            id="reject-reason"
            placeholder="Explain why this top-up is being rejected (e.g. reference not found on bank statement)..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            minLength={5}
            maxLength={500}
            disabled={isPending}
            required
            rows={4}
            className="resize-none"
          />
          <p className="text-xs text-muted-foreground">
            Shown to the provider. Transfer references of rejected top-ups cannot be reused.
          </p>
        </div>

        <Alert variant="destructive" className="mb-0">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription className="text-xs">
            Rejecting this top-up marks it as rejected and cannot be undone.
          </AlertDescription>
        </Alert>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button type="submit" variant="destructive" disabled={isPending || reason.trim().length < 5} className="gap-1">
            {isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <XCircle className="h-3.5 w-3.5" />}
            Reject Top-up
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}
