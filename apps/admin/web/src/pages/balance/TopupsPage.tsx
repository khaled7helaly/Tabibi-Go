/**
 * src/pages/balance/TopupsPage.tsx
 * ------------------------------------------------------------------
 * GET /balance/top-ups — the bank-transfer queue, pending (oldest first) by
 * default. A pending top-up is recorded (money moves: re-asks the password,
 * an amount sent here replaces the provider's declared amount to match the
 * bank statement) or rejected (no money moves, reason only; the reference can
 * never be used again).
 */

import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { notify } from '@/lib/notify'

import { BalanceTabs } from '@/components/balance/BalanceTabs'
import { TopupStatusBadge } from '@/components/balance/balance-badges'
import { MoneyActionDialog } from '@/components/balance/MoneyActionDialog'
import { FilterTabs, LoadErrorCard, Pager } from '@/components/data/list-helpers'
import { ReasonDialog } from '@/components/providers/ReasonDialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import {
  MONEY_LIMITS,
  useGetTopupsQuery,
  useRecordTopupMutation,
  useRejectTopupMutation,
  type TopupItem,
  type TopupStatus,
} from '@/features/balance/balanceApi'
import { apiErrorMessage } from '@/lib/apiError'
import { formatDateTime, formatPiastres, piastresToEgpInput } from '@/lib/format'

const PAGE_SIZE = 20

const STATUS_TABS = [
  { value: 'pending', labelKey: 'balance.topupStatus.pending' },
  { value: 'recorded', labelKey: 'balance.topupStatus.recorded' },
  { value: 'rejected', labelKey: 'balance.topupStatus.rejected' },
  { value: 'all', labelKey: 'balance.topupAll' },
]

const egpToPiastres = (text: string): number | null => {
  const value = Number(text)
  if (!Number.isFinite(value)) return null
  const piastres = Math.round(value * 100)
  return Math.abs(piastres - value * 100) < 1e-6 ? piastres : null
}

export function TopupsPage() {
  const { t } = useTranslation()
  const [status, setStatus] = useState<TopupStatus | 'all'>('pending')
  const [page, setPage] = useState(1)
  const [recordingTopup, setRecordingTopup] = useState<TopupItem | null>(null)
  const [rejectingTopup, setRejectingTopup] = useState<TopupItem | null>(null)
  const [amountInput, setAmountInput] = useState('')

  const { data, isLoading, isError, refetch } = useGetTopupsQuery({ status, page })
  const [record, { isLoading: recording }] = useRecordTopupMutation()
  const [reject, { isLoading: rejecting }] = useRejectTopupMutation()

  const piastres = egpToPiastres(amountInput)
  const recordValid =
    piastres !== null && piastres >= MONEY_LIMITS.minTopup && piastres <= MONEY_LIMITS.maxTopup

  const submitRecord = async (currentPassword: string) => {
    if (!recordingTopup || piastres === null) return
    try {
      const result = await record({
        id: recordingTopup.id,
        currentPassword,
        // send a corrected amount only when it differs from the declared one
        ...(piastres !== recordingTopup.amount ? { amount: piastres } : {}),
      }).unwrap()
      notify.success(t('balance.topupRecorded', { balance: formatPiastres(result.balanceAfter) }))
      setRecordingTopup(null)
    } catch (error) {
      notify.error(apiErrorMessage(error, t('balance.actionError')))
    }
  }

  const submitReject = async (reason: string) => {
    if (!rejectingTopup) return
    try {
      await reject({ id: rejectingTopup.id, rejectionReason: reason }).unwrap()
      notify.success(t('balance.topupRejected'))
      setRejectingTopup(null)
    } catch (error) {
      notify.error(apiErrorMessage(error, t('balance.actionError')))
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{t('balance.topupsTitle')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('balance.topupsDescription')}</p>
      </div>

      <BalanceTabs active="topups" />

      <FilterTabs
        tabs={STATUS_TABS}
        value={status}
        onChange={(value) => {
          setStatus(value as TopupStatus | 'all')
          setPage(1)
        }}
        label={t('balance.topupStatusLabel')}
      />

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
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('balance.colProvider')}</TableHead>
                  <TableHead className="text-end">{t('balance.colAmount')}</TableHead>
                  <TableHead>{t('balance.colReference')}</TableHead>
                  <TableHead>{t('balance.colDate')}</TableHead>
                  <TableHead>{t('balance.colStatus')}</TableHead>
                  <TableHead>{t('balance.colDecision')}</TableHead>
                  {status === 'pending' && <TableHead className="text-end">{t('balance.colActions')}</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground">
                      {t('balance.emptyTopups')}
                    </TableCell>
                  </TableRow>
                )}
                {data.items.map((topup) => (
                  <TableRow key={topup.id}>
                    <TableCell className="font-medium">{topup.provider?.fullName ?? '—'}</TableCell>
                    <TableCell className="text-end font-medium" dir="ltr">
                      {formatPiastres(topup.amount)}
                    </TableCell>
                    <TableCell dir="ltr" className="text-start font-mono text-xs">
                      {topup.transferReference}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {formatDateTime(topup.createdAt)}
                    </TableCell>
                    <TableCell>
                      <TopupStatusBadge status={topup.status} />
                    </TableCell>
                    <TableCell className="max-w-56 truncate text-muted-foreground">
                      {topup.status === 'recorded' &&
                        t('balance.recordedByAt', {
                          name: topup.recordedBy?.name ?? '—',
                          date: formatDateTime(topup.recordedAt),
                        })}
                      {topup.status === 'rejected' && (topup.rejectionReason ?? '—')}
                      {topup.status === 'pending' && '—'}
                    </TableCell>
                    {status === 'pending' && (
                      <TableCell className="text-end">
                        {topup.status === 'pending' && (
                          <div className="flex justify-end gap-2">
                            <Button
                              size="sm"
                              variant="positive"
                              onClick={() => {
                                setAmountInput(piastresToEgpInput(topup.amount))
                                setRecordingTopup(topup)
                              }}
                            >
                              {t('balance.record')}
                            </Button>
                            <Button size="sm" variant="negative" onClick={() => setRejectingTopup(topup)}>
                              {t('balance.reject')}
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
          <Pager page={data.page} limit={PAGE_SIZE} total={data.total} onPage={setPage} />
        </>
      )}

      <MoneyActionDialog
        open={recordingTopup !== null}
        onOpenChange={(open) => !open && setRecordingTopup(null)}
        title={t('balance.recordTitle')}
        body={t('balance.recordBody')}
        confirmLabel={t('balance.record')}
        busy={recording}
        valid={recordValid}
        onConfirm={(password) => void submitRecord(password)}
      >
        <div className="space-y-2">
          <Label htmlFor="record-amount">{t('balance.finalAmountLabel')}</Label>
          <Input
            id="record-amount"
            dir="ltr"
            inputMode="decimal"
            value={amountInput}
            onChange={(event) => setAmountInput(event.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            {t('balance.declaredAmount', {
              amount: recordingTopup ? formatPiastres(recordingTopup.amount) : '—',
            })}
          </p>
        </div>
      </MoneyActionDialog>

      <ReasonDialog
        open={rejectingTopup !== null}
        onOpenChange={(open) => !open && setRejectingTopup(null)}
        title={t('balance.rejectTitle')}
        body={t('balance.rejectBody')}
        confirmLabel={t('balance.reject')}
        busy={rejecting}
        onConfirm={(reason) => void submitReject(reason)}
      />
    </div>
  )
}
