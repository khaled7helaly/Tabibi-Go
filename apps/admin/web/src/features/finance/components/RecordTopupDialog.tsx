/**
 * src/features/finance/components/RecordTopupDialog.tsx
 * ------------------------------------------------------------------
 * Dialog for recording a pending bank top-up (PATCH /balance/top-ups/:id/record).
 * Supports optionally correcting the transferred amount from the bank statement
 * and requires `currentPassword` for reauthentication.
 */

import * as React from 'react'
import { Loader2, AlertTriangle, Info, CheckCircle, Lock } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { formatPiastres } from '@/lib/format'
import { queryErrorMessage } from '@/lib/queryError'
import { useRecordTopupMutation } from '../api/endpoints'
import { toast } from 'sonner'

interface PendingTopupSummary {
  id: string
  providerName: string
  amount: number // piastres
  transferReference?: string
}

interface RecordTopupDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  topup: PendingTopupSummary | null
  onSuccess?: () => void
}

const MIN_TOPUP_EGP = 200
const MAX_TOPUP_EGP = 1000000

export function RecordTopupDialog({ open, onOpenChange, topup, onSuccess }: RecordTopupDialogProps) {
  if (!topup) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <RecordTopupDialogBody
          key={topup.id}
          topup={topup}
          onClose={() => onOpenChange(false)}
          onSuccess={onSuccess}
        />
      )}
    </Dialog>
  )
}

function RecordTopupDialogBody({
  topup,
  onClose,
  onSuccess,
}: {
  topup: PendingTopupSummary
  onClose: () => void
  onSuccess?: () => void
}) {
  const [amount, setAmount] = React.useState(() => (topup.amount / 100).toFixed(2))
  const [currentPassword, setCurrentPassword] = React.useState('')
  const [recordTopup, { isLoading: isPending }] = useRecordTopupMutation()

  const amountValue = parseFloat(amount)
  const isValidAmount = !isNaN(amountValue) && amountValue >= MIN_TOPUP_EGP && amountValue <= MAX_TOPUP_EGP
  const editedPiastres = isValidAmount ? Math.round(amountValue * 100) : topup.amount
  const amountChanged = editedPiastres !== topup.amount

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!isValidAmount) {
      toast.error(`Amount must be between ${MIN_TOPUP_EGP} and ${MAX_TOPUP_EGP.toLocaleString()} EGP`)
      return
    }

    if (!currentPassword.trim()) {
      toast.error('Please enter your current password to confirm')
      return
    }

    try {
      await recordTopup({
        id: topup.id,
        data: {
          ...(amountChanged ? { amount: editedPiastres } : {}),
          currentPassword,
        },
      }).unwrap()

      toast.success('Top-up recorded successfully')
      onSuccess?.()
      onClose()
    } catch (error: unknown) {
      toast.error(queryErrorMessage(error))
    }
  }

  return (
    <DialogContent className="max-w-md">
      <DialogHeader>
        <DialogTitle>Record Pending Top-up</DialogTitle>
        <DialogDescription>
          Confirm bank statement match for <strong>{topup.providerName || 'Provider'}</strong>
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Alert variant="outline" className="mb-0">
          <Info className="h-4 w-4" />
          <AlertDescription className="text-sm space-y-1">
            <div>
              Submitted Amount: <strong className="font-mono">{formatPiastres(topup.amount)}</strong>
            </div>
            {topup.transferReference && (
              <div>
                Transfer Ref: <code className="font-mono text-xs">{topup.transferReference}</code>
              </div>
            )}
          </AlertDescription>
        </Alert>

        <div className="space-y-2">
          <Label htmlFor="record-amount">Confirmed Bank Amount (EGP) *</Label>
          <div className="relative">
            <Input
              id="record-amount"
              type="number"
              min={MIN_TOPUP_EGP}
              max={MAX_TOPUP_EGP}
              step="0.01"
              placeholder="200.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="text-right font-mono text-lg pe-12"
              disabled={isPending}
              required
              autoFocus
            />
            <span className="absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">EGP</span>
          </div>
          <p className="text-xs text-muted-foreground">
            Adjust only if the bank statement shows a different amount (min {MIN_TOPUP_EGP} EGP).
          </p>
        </div>

        {amount && isValidAmount && (
          <Alert variant="default" className="mb-0 border-green-500/50 bg-green-500/10">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-sm flex items-center justify-between">
              <span>Amount to Credit:</span>
              <span className="text-green-600 font-bold font-mono">+{formatPiastres(editedPiastres)}</span>
            </AlertDescription>
          </Alert>
        )}

        <div className="space-y-2">
          <Label htmlFor="record-password" className="flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5 text-muted-foreground" />
            Current Password *
          </Label>
          <Input
            id="record-password"
            type="password"
            placeholder="Enter your password to confirm"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            disabled={isPending}
            required
            autoComplete="current-password"
          />
        </div>

        <Alert variant="outline" className="mb-0">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription className="text-xs">
            Recording this top-up credits the provider's balance and creates a ledger entry in one transaction.
          </AlertDescription>
        </Alert>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button type="submit" disabled={isPending} className="gap-1">
            {isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle className="h-3.5 w-3.5" />}
            Record Top-up
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}
