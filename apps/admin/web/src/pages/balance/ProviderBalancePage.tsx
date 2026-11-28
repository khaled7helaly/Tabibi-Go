/**
 * src/pages/balance/ProviderBalancePage.tsx
 * ------------------------------------------------------------------
 * GET /balance/providers/:providerId — one provider's balance with the count
 * of pending top-ups and the 10 newest ledger entries.
 * Two money actions live here, both re-ask the staff password:
 *   - POST .../adjustments          (owner/super-admin; reason + requestId)
 *   - POST /balance/top-ups         (a transfer recorded directly, no request)
 * The requestId is generated per dialog opening, so a retry of the same
 * submit is idempotent and a new dialog is a new adjustment.
 */

import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import { useVtNavigate } from '@/lib/useVtNavigate'
import { notify } from '@/lib/notify'

import { BalanceTabs } from '@/components/balance/BalanceTabs'
import { LedgerTypeBadge } from '@/components/balance/balance-badges'
import { MoneyActionDialog } from '@/components/balance/MoneyActionDialog'
import { LoadErrorCard } from '@/components/data/list-helpers'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import {
  MONEY_LIMITS,
  useAdjustProviderBalanceMutation,
  useGetProviderBalanceQuery,
  useRecordDirectTopupMutation,
} from '@/features/balance/balanceApi'
import { useAccess } from '@/hooks/useAccess'
import { apiErrorMessage } from '@/lib/apiError'
import { formatDateTime, formatPiastres, formatSignedPiastres, formatNumber, humanize } from '@/lib/format'
import { cn } from '@/lib/utils'

// EGP text -> integer piastres, or null when not a whole piastre amount
const egpToPiastres = (text: string): number | null => {
  const value = Number(text)
  if (!Number.isFinite(value)) return null
  const piastres = Math.round(value * 100)
  return Math.abs(piastres - value * 100) < 1e-6 ? piastres : null
}

const ADJUST_REASON_MIN = 5
const ADJUST_REASON_MAX = 300

export function ProviderBalancePage() {
  const navigate = useVtNavigate()
  const { providerId = '' } = useParams()
  const { t, i18n } = useTranslation()
  const { hasRole } = useAccess()
  const canAdjust = hasRole(['owner', 'super-admin'])

  const { data, isLoading, isError, refetch } = useGetProviderBalanceQuery(providerId)
  const [adjust, { isLoading: adjusting }] = useAdjustProviderBalanceMutation()
  const [recordDirect, { isLoading: recording }] = useRecordDirectTopupMutation()

  const [adjustOpen, setAdjustOpen] = useState(false)
  const [adjustAmount, setAdjustAmount] = useState('')
  const [adjustReason, setAdjustReason] = useState('')
  const [adjustRequestId, setAdjustRequestId] = useState('')
  const [directOpen, setDirectOpen] = useState(false)
  const [directAmount, setDirectAmount] = useState('')
  const [directReference, setDirectReference] = useState('')

  const adjustPiastres = egpToPiastres(adjustAmount)
  const adjustValid =
    adjustPiastres !== null &&
    adjustPiastres !== 0 &&
    Math.abs(adjustPiastres) <= MONEY_LIMITS.maxAdjustment &&
    adjustReason.trim().length >= ADJUST_REASON_MIN &&
    adjustReason.trim().length <= ADJUST_REASON_MAX

  const directPiastres = egpToPiastres(directAmount)
  const directValid =
    directPiastres !== null &&
    directPiastres >= MONEY_LIMITS.minTopup &&
    directPiastres <= MONEY_LIMITS.maxTopup &&
    /^[A-Za-z0-9 _/-]{3,64}$/.test(directReference.trim())

  const submitAdjust = async (currentPassword: string) => {
    if (adjustPiastres === null) return
    try {
      const result = await adjust({
        providerId,
        amount: adjustPiastres,
        reason: adjustReason.trim(),
        requestId: adjustRequestId,
        currentPassword,
      }).unwrap()
      notify.success(t('balance.adjusted', { balance: formatPiastres(result.balanceAfter) }))
      setAdjustOpen(false)
    } catch (error) {
      notify.error(apiErrorMessage(error, t('balance.actionError')))
    }
  }

  const submitDirect = async (currentPassword: string) => {
    if (directPiastres === null) return
    try {
      const result = await recordDirect({
        providerId,
        amount: directPiastres,
        transferReference: directReference.trim(),
        currentPassword,
      }).unwrap()
      notify.success(t('balance.recorded', { balance: formatPiastres(result.balanceAfter) }))
      setDirectOpen(false)
    } catch (error) {
      notify.error(apiErrorMessage(error, t('balance.actionError')))
    }
  }

  return (
    <div className="space-y-6">
      <BalanceTabs active="providers" />

      {isError && <LoadErrorCard onRetry={() => void refetch()} />}

      {isLoading && (
        <Card aria-busy="true">
          <CardContent className="p-6">
            <div className="h-40 animate-pulse rounded bg-muted" />
          </CardContent>
        </Card>
      )}

      {data && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link to="/balance" onClick={(e) => { e.preventDefault(); navigate('/balance') }}>{t('balance.backToProviders')}</Link>
            </Button>
            <Button size="sm" variant="positive" onClick={() => setDirectOpen(true)}>
              {t('balance.recordTransfer')}
            </Button>
            {canAdjust && (
              <Button
                size="sm"
                variant="positive"
                onClick={() => {
                  setAdjustAmount('')
                  setAdjustReason('')
                  setAdjustRequestId(crypto.randomUUID())
                  setAdjustOpen(true)
                }}
              >
                {t('balance.adjust')}
              </Button>
            )}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>{data.provider.fullName ?? '—'}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                {data.provider.profession
                  ? i18n.language === 'ar' && data.provider.profession.nameAr
                    ? data.provider.profession.nameAr
                    : humanize(data.provider.profession.code)
                  : '—'}{' '}
                {data.provider.isApproved ? t('balance.approved') : t('balance.notApproved')}
              </p>
              <p
                className={cn('text-3xl font-semibold', data.balance <= 0 && 'text-destructive')}
                dir="ltr"
              >
                {formatPiastres(data.balance)}
              </p>
              <p className="text-sm text-muted-foreground">
                {t('balance.pendingTopups', { count: formatNumber(data.pendingTopups) })}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t('balance.lastEntries')}</CardTitle>
            </CardHeader>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('balance.colDate')}</TableHead>
                  <TableHead>{t('balance.colType')}</TableHead>
                  <TableHead className="text-end">{t('balance.colAmount')}</TableHead>
                  <TableHead className="text-end">{t('balance.colBalanceAfter')}</TableHead>
                  <TableHead>{t('balance.colReason')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.lastEntries.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground">
                      {t('balance.emptyEntries')}
                    </TableCell>
                  </TableRow>
                )}
                {data.lastEntries.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {formatDateTime(entry.createdAt)}
                    </TableCell>
                    <TableCell>
                      <LedgerTypeBadge type={entry.type} />
                    </TableCell>
                    <TableCell className="text-end font-medium" dir="ltr">
                      {formatSignedPiastres(entry.amount)}
                    </TableCell>
                    <TableCell className="text-end text-muted-foreground" dir="ltr">
                      {formatPiastres(entry.balanceAfter)}
                    </TableCell>
                    <TableCell className="max-w-64 truncate text-muted-foreground">
                      {entry.reason ?? entry.reference ?? '—'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>

          <MoneyActionDialog
            open={adjustOpen}
            onOpenChange={setAdjustOpen}
            title={t('balance.adjustTitle')}
            body={t('balance.adjustBody')}
            confirmLabel={t('balance.adjust')}
            busy={adjusting}
            valid={adjustValid}
            onConfirm={(password) => void submitAdjust(password)}
          >
            <div className="space-y-2">
              <Label htmlFor="adjust-amount">{t('balance.amountLabel')}</Label>
              <Input
                id="adjust-amount"
                dir="ltr"
                inputMode="decimal"
                value={adjustAmount}
                onChange={(event) => setAdjustAmount(event.target.value)}
              />
              <p className="text-xs text-muted-foreground">{t('balance.amountHint')}</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="adjust-reason">{t('balance.reasonLabel')}</Label>
              <Textarea
                id="adjust-reason"
                value={adjustReason}
                onChange={(event) => setAdjustReason(event.target.value)}
                rows={3}
              />
              <p className="text-xs text-muted-foreground">
                {adjustReason.trim().length}/{ADJUST_REASON_MAX}
              </p>
            </div>
          </MoneyActionDialog>

          <MoneyActionDialog
            open={directOpen}
            onOpenChange={setDirectOpen}
            title={t('balance.recordTransferTitle')}
            body={t('balance.recordTransferBody')}
            confirmLabel={t('balance.recordTransfer')}
            busy={recording}
            valid={directValid}
            onConfirm={(password) => void submitDirect(password)}
          >
            <div className="space-y-2">
              <Label htmlFor="direct-amount">{t('balance.topupAmountLabel')}</Label>
              <Input
                id="direct-amount"
                dir="ltr"
                inputMode="decimal"
                value={directAmount}
                onChange={(event) => setDirectAmount(event.target.value)}
              />
              <p className="text-xs text-muted-foreground">{t('balance.topupAmountHint')}</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="direct-reference">{t('balance.referenceLabel')}</Label>
              <Input
                id="direct-reference"
                dir="ltr"
                value={directReference}
                onChange={(event) => setDirectReference(event.target.value)}
              />
              <p className="text-xs text-muted-foreground">{t('balance.referenceHint')}</p>
            </div>
          </MoneyActionDialog>
        </>
      )}
    </div>
  )
}
