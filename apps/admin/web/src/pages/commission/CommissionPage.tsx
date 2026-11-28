/**
 * src/pages/commission/CommissionPage.tsx
 * ------------------------------------------------------------------
 * GET /commission — the platform commission rate (a fraction; 0.10 = 10%),
 * with who set it and when. Owner/super-admin can change it
 * (PATCH /commission): the rate goes in as a percent (10.5 -> 0.105), at
 * most 50 with 2 percent-decimals, and the route re-asks the password. A new
 * rate applies only to bookings completed after the change.
 */

import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { notify } from '@/lib/notify'

import { MoneyActionDialog } from '@/components/balance/MoneyActionDialog'
import { LoadErrorCard } from '@/components/data/list-helpers'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useGetCommissionQuery, useUpdateCommissionMutation } from '@/features/balance/balanceApi'
import { useAccess } from '@/hooks/useAccess'
import { apiErrorMessage } from '@/lib/apiError'
import { formatDateTime, formatNumber } from '@/lib/format'

export function CommissionPage() {
  const { t } = useTranslation()
  const { hasRole } = useAccess()
  const canChange = hasRole(['owner', 'super-admin'])

  const { data, isLoading, isError, refetch } = useGetCommissionQuery()
  const [update, { isLoading: updating }] = useUpdateCommissionMutation()
  const [open, setOpen] = useState(false)
  const [percentInput, setPercentInput] = useState('')

  const percent = Number(percentInput)
  const percentValid =
    percentInput.trim() !== '' &&
    Number.isFinite(percent) &&
    percent >= 0 &&
    percent <= 50 &&
    Math.abs(Math.round(percent * 100) - percent * 100) < 1e-6

  const submit = async (currentPassword: string) => {
    try {
      const result = await update({ rate: percent / 100, currentPassword }).unwrap()
      notify.success(t('commission.updated', { percent: formatNumber(result.rate * 100) }))
      setOpen(false)
    } catch (error) {
      notify.error(apiErrorMessage(error, t('commission.actionError')))
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{t('commission.title')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('commission.description')}</p>
      </div>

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
            <CardHeader>
              <CardTitle className="text-base">{t('commission.currentRate')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-3xl font-semibold" dir="ltr">
                {formatNumber(data.percent)}%
              </p>
              <p className="text-sm text-muted-foreground">
                {data.source === 'default'
                  ? t('commission.sourceDefault')
                  : t('commission.sourceSetting', {
                      name: data.updatedBy?.name ?? '—',
                      date: formatDateTime(data.updatedAt),
                    })}
              </p>
            </CardContent>
          </Card>

          {canChange && (
            <Button
              variant="positive"
              onClick={() => {
                setPercentInput('')
                setOpen(true)
              }}
            >
              {t('commission.changeRate')}
            </Button>
          )}
        </>
      )}

      <MoneyActionDialog
        open={open}
        onOpenChange={setOpen}
        title={t('commission.changeTitle')}
        body={t('commission.changeBody')}
        confirmLabel={t('commission.changeRate')}
        busy={updating}
        valid={percentValid}
        onConfirm={(password) => void submit(password)}
      >
        <div className="space-y-2">
          <Label htmlFor="commission-rate">{t('commission.rateLabel')}</Label>
          <Input
            id="commission-rate"
            dir="ltr"
            inputMode="decimal"
            value={percentInput}
            onChange={(event) => setPercentInput(event.target.value)}
          />
          <p className="text-xs text-muted-foreground">{t('commission.rateHint')}</p>
        </div>
      </MoneyActionDialog>
    </div>
  )
}
