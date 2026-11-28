/**
 * src/pages/patients/VerificationDetailPage.tsx
 * ------------------------------------------------------------------
 * GET /patient-verifications/:id — the decision screen: both photos (national ID
 * and selfie), the patient (no full address, no health data), the masked account,
 * and the patient's earlier submissions.
 * PATCH .../approve approves; PATCH .../reject needs a 5-500 character reason the
 * patient will read. Only a pending submission can be decided: the API answers
 * 400 (already decided) or 409 (changed meanwhile); both show the server's message
 * as a toast and refetch, so the screen always shows the truth.
 */

import { useState } from 'react'
import { useParams } from 'react-router'
import { useVtNavigate } from '@/lib/useVtNavigate'
import { useTranslation } from 'react-i18next'
import { notify } from '@/lib/notify'

import { LoadErrorCard, StatusBadge } from '@/components/data/list-helpers'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import {
  useApproveVerificationMutation,
  useGetVerificationQuery,
  useRejectVerificationMutation,
} from '@/features/patients/patientsApi'
import { ageFromDob, formatDate, formatDateTime } from '@/lib/format'

const REASON_MIN = 5
const REASON_MAX = 500

function apiMessage(error: unknown, fallback: string): string {
  if (typeof error === 'object' && error !== null && 'data' in error) {
    const data = (error as { data?: { message?: unknown } }).data
    if (data && typeof data.message === 'string') return data.message
  }
  return fallback
}

export function VerificationDetailPage() {
  const { t } = useTranslation()
  const navigate = useVtNavigate()
  const { id = '' } = useParams()

  const { data, isLoading, isError, refetch } = useGetVerificationQuery(id)
  const [approve, { isLoading: approving }] = useApproveVerificationMutation()
  const [reject, { isLoading: rejecting }] = useRejectVerificationMutation()

  const [approveOpen, setApproveOpen] = useState(false)
  const [rejectOpen, setRejectOpen] = useState(false)
  const [reason, setReason] = useState('')

  const busy = approving || rejecting
  const reasonTrimmed = reason.trim()
  const reasonInvalid = reasonTrimmed.length < REASON_MIN || reasonTrimmed.length > REASON_MAX

  const onApprove = async () => {
    try {
      await approve(id).unwrap()
      notify.success(t('verifications.approveSuccess'))
      setApproveOpen(false)
      void navigate('/patient-verifications')
    } catch (error) {
      setApproveOpen(false)
      notify.error(apiMessage(error, t('verifications.decideError')))
      void refetch()
    }
  }

  const onReject = async () => {
    if (reasonInvalid) return
    try {
      await reject({ id, rejectionReason: reasonTrimmed }).unwrap()
      notify.success(t('verifications.rejectSuccess'))
      setRejectOpen(false)
      void navigate('/patient-verifications')
    } catch (error) {
      setRejectOpen(false)
      notify.error(apiMessage(error, t('verifications.decideError')))
      void refetch()
    }
  }

  if (isError) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold">{t('verifications.detailTitle')}</h1>
        <LoadErrorCard onRetry={() => void refetch()} />
      </div>
    )
  }

  if (isLoading || !data) {
    return (
      <div className="space-y-6" aria-busy="true">
        <div className="h-8 w-64 animate-pulse rounded bg-muted" />
        <Card>
          <CardContent className="p-6">
            <div className="h-64 animate-pulse rounded bg-muted" />
          </CardContent>
        </Card>
      </div>
    )
  }

  const { verification, patient, user, history } = data
  const pending = verification.status === 'pending'
  const age = ageFromDob(patient?.dateOfBirth ?? null)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{t('verifications.detailTitle')}</h1>
          <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
            <StatusBadge status={verification.status} />
            <span>{formatDateTime(verification.createdAt)}</span>
          </p>
        </div>
        <Button variant="outline" onClick={() => void navigate('/patient-verifications')}>
          {t('verifications.backToQueue')}
        </Button>
      </div>

      {!pending && (
        <Card>
          <CardContent className="p-4 text-sm text-muted-foreground">
            {t('verifications.alreadyDecided', {
              status: t(`status.${verification.status}`),
              reviewer: verification.reviewedBy?.name ?? '—',
              date: verification.reviewedAt ? formatDateTime(verification.reviewedAt) : '—',
            })}
            {verification.rejectionReason ? `: ${verification.rejectionReason}` : ''}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('verifications.idDocument')}</CardTitle>
          </CardHeader>
          <CardContent>
            <img
              src={verification.idDocumentUrl}
              alt={t('verifications.idDocument')}
              className="w-full rounded-md border object-contain"
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('verifications.selfie')}</CardTitle>
          </CardHeader>
          <CardContent>
            <img
              src={verification.selfieUrl}
              alt={t('verifications.selfie')}
              className="w-full rounded-md border object-contain"
            />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t('patients.infoTitle')}</CardTitle>
          <CardDescription>
            {patient ? <StatusBadge status={patient.identityStatus} /> : null}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div>
              <dt className="text-xs text-muted-foreground">{t('patients.colName')}</dt>
              <dd className="text-sm font-medium">{patient?.fullName ?? t('patients.unnamed')}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{t('patients.colGender')}</dt>
              <dd className="text-sm font-medium">{patient?.gender ? t(`gender.${patient.gender}`) : '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{t('patients.dob')}</dt>
              <dd className="text-sm font-medium">
                {formatDate(patient?.dateOfBirth ?? null)}
                {age !== null ? ` (${t('patients.ageYears', { age })})` : ''}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{t('patients.location')}</dt>
              <dd className="text-sm font-medium">
                {[patient?.location.governorate, patient?.location.area].filter(Boolean).join(' · ') || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{t('patients.colPhone')}</dt>
              <dd className="text-sm font-medium" dir="ltr">
                {user?.phoneMasked ?? '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{t('patients.account')}</dt>
              <dd className="text-sm font-medium">
                {user ? (user.isActive ? t('patients.accountActive') : t('patients.accountInactive')) : '—'}
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      {history.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('verifications.historyTitle')}</CardTitle>
            <CardDescription>{t('verifications.historyDescription')}</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {history.map((item) => (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <span className="flex items-center gap-3">
                    <StatusBadge status={item.status} />
                    <span className="text-muted-foreground">{formatDateTime(item.createdAt)}</span>
                  </span>
                  {item.rejectionReason ? (
                    <span className="text-xs text-muted-foreground">{item.rejectionReason}</span>
                  ) : null}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {pending && (
        <div className="flex flex-wrap gap-3">
          <Button variant="negative" disabled={busy} onClick={() => setRejectOpen(true)}>
            {t('verifications.reject')}
          </Button>
          <Button variant="positive" disabled={busy} onClick={() => setApproveOpen(true)}>
            {t('verifications.approve')}
          </Button>
        </div>
      )}

      <Dialog open={approveOpen} onOpenChange={setApproveOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('verifications.approveConfirmTitle')}</DialogTitle>
            <DialogDescription>{t('verifications.approveConfirmBody')}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" disabled={busy} onClick={() => setApproveOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant="positive" disabled={busy} onClick={() => void onApprove()}>
              {t('verifications.approve')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('verifications.rejectTitle')}</DialogTitle>
            <DialogDescription>{t('verifications.rejectBody')}</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Textarea
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder={t('verifications.reasonPlaceholder')}
              rows={4}
              maxLength={REASON_MAX}
              aria-invalid={reason.length > 0 && reasonInvalid}
            />
            <p className="text-xs text-muted-foreground">
              {t('verifications.reasonHint', { min: REASON_MIN, max: REASON_MAX, count: reasonTrimmed.length })}
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" disabled={busy} onClick={() => setRejectOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant="negative" disabled={busy || reasonInvalid} onClick={() => void onReject()}>
              {t('verifications.reject')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
