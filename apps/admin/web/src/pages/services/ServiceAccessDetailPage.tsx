/**
 * src/pages/services/ServiceAccessDetailPage.tsx
 * ------------------------------------------------------------------
 * GET /service-accesses/:id — the review screen of one service request: the
 * provider (with a link to their application), the catalog service, the
 * computed blockers and readyToApprove, the practical exams (own card), the
 * service card once it exists, and the status-driven actions:
 *   requested | in_assessment -> Approve (server refuses while a blocker
 *                                stands), Reject (5-500 character reason),
 *                                schedule an exam when the catalog needs one
 *   approved                  -> Revoke (owner/super-admin, re-asks the password)
 * rejected / revoked          -> no actions; the decision and reason are shown.
 * Every action can answer 400 (wrong state, blockers) or 409 (changed
 * meanwhile): the server's own message is toasted and the screen refetches.
 */

import { useState } from 'react'
import { useParams } from 'react-router'
import { useVtNavigate } from '@/lib/useVtNavigate'
import { useTranslation } from 'react-i18next'
import { notify } from '@/lib/notify'

import { LoadErrorCard } from '@/components/data/list-helpers'
import { ConfirmDialog } from '@/components/providers/ConfirmDialog'
import { ReasonDialog } from '@/components/providers/ReasonDialog'
import { AccessStatusBadge, CardStatusBadge } from '@/components/services/service-badges'
import { RevokeAccessDialog } from '@/components/services/RevokeAccessDialog'
import { ServiceExamSection } from '@/components/services/ServiceExamSection'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  useApproveServiceAccessMutation,
  useGetServiceAccessQuery,
  useRejectServiceAccessMutation,
  useRevokeServiceAccessMutation,
} from '@/features/services/servicesApi'
import { useAccess } from '@/hooks/useAccess'
import { apiErrorMessage } from '@/lib/apiError'
import { formatDateTime, formatEgp, formatNumber, humanize } from '@/lib/format'

const BLOCKER_KEYS = ['catalog_inactive', 'provider_not_approved', 'profession_mismatch', 'exam_not_passed', 'assessment_open']

function BlockerText({ blocker }: { blocker: string }) {
  const { t } = useTranslation()
  if (BLOCKER_KEYS.includes(blocker)) return <>{t(`serviceAccess.blocker_${blocker}`)}</>
  return <>{humanize(blocker)}</>
}

export function ServiceAccessDetailPage() {
  const { t, i18n } = useTranslation()
  const navigate = useVtNavigate()
  const { id = '' } = useParams()
  const { hasRole } = useAccess()
  const canRevoke = hasRole(['owner', 'super-admin'])

  const { data, isLoading, isError, refetch } = useGetServiceAccessQuery(id)
  const [approveAccess, { isLoading: approving }] = useApproveServiceAccessMutation()
  const [rejectAccess, { isLoading: rejecting }] = useRejectServiceAccessMutation()
  const [revokeAccess, { isLoading: revoking }] = useRevokeServiceAccessMutation()
  const busy = approving || rejecting || revoking

  const [approveOpen, setApproveOpen] = useState(false)
  const [rejectOpen, setRejectOpen] = useState(false)
  const [revokeOpen, setRevokeOpen] = useState(false)

  const fail = (error: unknown) => {
    notify.error(apiErrorMessage(error, t('serviceAccess.actionError')))
    void refetch()
  }

  const onApprove = async () => {
    try {
      await approveAccess(id).unwrap()
      notify.success(t('serviceAccess.approved'))
      setApproveOpen(false)
    } catch (error) {
      setApproveOpen(false)
      fail(error)
    }
  }

  const onReject = async (reason: string) => {
    try {
      await rejectAccess({ id, rejectionReason: reason }).unwrap()
      notify.success(t('serviceAccess.rejected'))
      setRejectOpen(false)
    } catch (error) {
      setRejectOpen(false)
      fail(error)
    }
  }

  const onRevoke = async (reason: string, currentPassword: string) => {
    try {
      await revokeAccess({ id, revocationReason: reason, currentPassword }).unwrap()
      notify.success(t('serviceAccess.revoked'))
      setRevokeOpen(false)
    } catch (error) {
      setRevokeOpen(false)
      fail(error)
    }
  }

  if (isError) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold">{t('serviceAccess.detailTitle')}</h1>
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

  const { access, provider, catalog, exams, card, blockers, readyToApprove } = data
  const open = access.status === 'requested' || access.status === 'in_assessment'
  const localized = (nameAr: string, nameEn: string) => (i18n.language === 'ar' ? nameAr : nameEn)
  const scheduledExam = exams.some((exam) => exam.status === 'scheduled')
  const canSchedule = open && (catalog?.requiresPracticalExam ?? false) && !scheduledExam

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{provider?.fullName ?? t('patients.unnamed')}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <AccessStatusBadge status={access.status} />
            {catalog ? <span>{localized(catalog.nameAr, catalog.nameEn)}</span> : null}
            <span>{formatDateTime(access.requestedAt)}</span>
          </p>
        </div>
        <Button variant="outline" onClick={() => void navigate('/service-accesses')}>
          {t('serviceAccess.backToQueue')}
        </Button>
      </div>

      {(access.status === 'approved' || access.status === 'rejected') && (
        <Card>
          <CardContent className="p-4 text-sm text-muted-foreground">
            {t('serviceAccess.decidedBy', {
              status: t(`accessStatus.${access.status}`),
              reviewer: access.reviewedBy?.name ?? '—',
              date: access.reviewedAt ? formatDateTime(access.reviewedAt) : '—',
            })}
            {access.rejectionReason ? `: ${access.rejectionReason}` : ''}
          </CardContent>
        </Card>
      )}
      {access.status === 'revoked' && (
        <Card>
          <CardContent className="p-4 text-sm text-muted-foreground">
            {t('serviceAccess.decidedBy', {
              status: t('accessStatus.revoked'),
              reviewer: access.revokedBy?.name ?? '—',
              date: access.revokedAt ? formatDateTime(access.revokedAt) : '—',
            })}
            {access.revocationReason ? `: ${access.revocationReason}` : ''}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('serviceAccess.providerTitle')}</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-2 gap-4">
              <div>
                <dt className="text-xs text-muted-foreground">{t('serviceAccess.colProvider')}</dt>
                <dd className="text-sm font-medium">{provider?.fullName ?? t('patients.unnamed')}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">{t('applications.colProfession')}</dt>
                <dd className="text-sm font-medium">
                  {provider?.profession ? localized(provider.profession.nameAr, provider.profession.nameEn) : '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">{t('serviceAccess.rating')}</dt>
                <dd className="text-sm font-medium">
                  {provider?.ratingAvg !== null && provider?.ratingAvg !== undefined
                    ? `${formatNumber(provider.ratingAvg)} (${formatNumber(provider.ratingCount)})`
                    : '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">{t('serviceAccess.experience')}</dt>
                <dd className="text-sm font-medium">
                  {provider?.yearsOfExperience !== null && provider?.yearsOfExperience !== undefined
                    ? t('serviceAccess.years', { count: formatNumber(provider.yearsOfExperience) })
                    : '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">{t('patients.colStatus')}</dt>
                <dd className="text-sm font-medium">
                  {provider?.isApproved ? (
                    <Badge variant="secondary" className="bg-green-600/10 text-green-800 dark:text-green-400">
                      {t('serviceAccess.approvedProvider')}
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="border-amber-500/50 text-amber-800 dark:text-amber-400">
                      {t('serviceAccess.notApprovedProvider')}
                    </Badge>
                  )}
                </dd>
              </div>
              {provider?.applicationId && (
                <div className="col-span-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void navigate(`/provider-applications/${provider.applicationId}`)}
                  >
                    {t('serviceAccess.viewApplication')}
                  </Button>
                </div>
              )}
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('serviceAccess.catalogTitle')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {catalog ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium">{localized(catalog.nameAr, catalog.nameEn)}</span>
                  <span className="text-xs text-muted-foreground" dir="ltr">
                    {catalog.code}
                  </span>
                  {!catalog.isActive && (
                    <Badge variant="outline" className="border-amber-500/50 text-amber-800 dark:text-amber-400">
                      {t('serviceAccess.catalogInactive')}
                    </Badge>
                  )}
                </div>
                {catalog.requirements.length > 0 && (
                  <div>
                    <p className="mb-1 text-xs font-medium text-muted-foreground">{t('catalog.requirementsTitle')}</p>
                    <ul className="list-disc space-y-1 ps-5 text-sm">
                      {catalog.requirements.map((line, index) => (
                        <li key={index}>{line}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {(catalog.practicalChecklist ?? []).length > 0 && (
                  <div>
                    <p className="mb-1 text-xs font-medium text-muted-foreground">{t('catalog.checklistTitle')}</p>
                    <ul className="list-disc space-y-1 ps-5 text-sm">
                      {(catalog.practicalChecklist ?? []).map((line, index) => (
                        <li key={index}>{line}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <dt className="text-xs text-muted-foreground">{t('catalog.durationsTitle')}</dt>
                    <dd>{(catalog.durationOptions ?? []).map((m) => t('serviceCards.minutes', { count: formatNumber(m) })).join(' · ') || '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">{t('catalog.priceTitle')}</dt>
                    <dd>
                      {catalog.priceReference
                        ? `${formatEgp(catalog.priceReference.min)} – ${formatEgp(catalog.priceReference.max)}`
                        : '—'}
                    </dd>
                  </div>
                </div>
                <Button variant="outline" size="sm" onClick={() => void navigate(`/service-catalog/${catalog.id}`)}>
                  {t('serviceAccess.viewCatalogItem')}
                </Button>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">—</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t('serviceAccess.blockersTitle')}</CardTitle>
        </CardHeader>
        <CardContent>
          {blockers.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t('serviceAccess.noBlockers')}</p>
          ) : (
            <ul className="list-disc space-y-1 ps-5 text-sm">
              {blockers.map((blocker) => (
                <li key={blocker}>
                  <BlockerText blocker={blocker} />
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <ServiceExamSection accessId={id} exams={exams} canSchedule={canSchedule} onChanged={() => void refetch()} />

      {card && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('serviceAccess.cardTitle')}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap items-center gap-4 text-sm">
              <CardStatusBadge status={card.status} />
              <span>
                {t('serviceCards.colPrice')}: {formatEgp(card.price)}
              </span>
              <span>
                {t('serviceCards.colDuration')}:{' '}
                {card.durationMinutes ? t('serviceCards.minutes', { count: formatNumber(card.durationMinutes) }) : '—'}
              </span>
              <span>
                {t('serviceCards.colPublished')}: {card.publishedAt ? formatDateTime(card.publishedAt) : '—'}
              </span>
            </div>
          </CardContent>
        </Card>
      )}

      {(open || (access.status === 'approved' && canRevoke)) && (
        <Card>
          <CardContent className="flex flex-wrap items-center gap-3 p-4">
            {open && (
              <>
                <Button variant="positive" disabled={busy || !readyToApprove} onClick={() => setApproveOpen(true)}>
                  {t('serviceAccess.approve')}
                </Button>
                <Button variant="negative" disabled={busy} onClick={() => setRejectOpen(true)}>
                  {t('serviceAccess.reject')}
                </Button>
              </>
            )}
            {access.status === 'approved' && canRevoke && (
              <Button variant="negative" disabled={busy} onClick={() => setRevokeOpen(true)}>
                {t('serviceAccess.revoke')}
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      <ConfirmDialog
        open={approveOpen}
        onOpenChange={setApproveOpen}
        title={t('serviceAccess.approveTitle')}
        body={t('serviceAccess.approveBody')}
        confirmLabel={t('serviceAccess.approve')}
        busy={approving}
        onConfirm={() => void onApprove()}
      />
      <ReasonDialog
        open={rejectOpen}
        onOpenChange={setRejectOpen}
        title={t('serviceAccess.rejectTitle')}
        body={t('serviceAccess.rejectBody')}
        confirmLabel={t('serviceAccess.reject')}
        busy={rejecting}
        onConfirm={(reason) => void onReject(reason)}
      />
      <RevokeAccessDialog
        open={revokeOpen}
        onOpenChange={setRevokeOpen}
        busy={revoking}
        onConfirm={(reason, password) => void onRevoke(reason, password)}
      />
    </div>
  )
}
