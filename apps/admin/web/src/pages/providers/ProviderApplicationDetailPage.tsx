/**
 * src/pages/providers/ProviderApplicationDetailPage.tsx
 * ------------------------------------------------------------------
 * GET /provider-applications/:id — the full review screen: provider and
 * profession, the four computed verification stages, the required-documents
 * checklist, the blockers, the documents (own card), interviews and practical
 * exams (own cards), the provider's service access requests (read-only here),
 * and the status-driven review actions:
 *   submitted          -> Start review
 *   under_review       -> Require interview (server refuses until documents are
 *                         complete) and Reject
 *   interview_required -> Approve (server refuses while any blocker stands)
 *                         and Reject
 * approved / rejected  -> no actions; the decision and its reason are shown.
 * Every action can answer 400 (wrong state, blockers) or 409 (changed
 * meanwhile): the server's own message is toasted and the screen refetches.
 */

import { useState } from 'react'
import { useParams } from 'react-router'
import { useVtNavigate } from '@/lib/useVtNavigate'
import { useTranslation } from 'react-i18next'
import { notify } from '@/lib/notify'

import { LoadErrorCard } from '@/components/data/list-helpers'
import { AssessmentSection } from '@/components/providers/AssessmentSection'
import { ConfirmDialog } from '@/components/providers/ConfirmDialog'
import { DocumentsCard } from '@/components/providers/DocumentsCard'
import { ReasonDialog } from '@/components/providers/ReasonDialog'
import { ApplicationStatusBadge, DocumentStatusBadge, StageBadge } from '@/components/providers/provider-badges'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  useApproveApplicationMutation,
  useGetApplicationQuery,
  useRejectApplicationMutation,
  useRequireInterviewMutation,
  useStartReviewMutation,
} from '@/features/providers/providersApi'
import { apiErrorMessage } from '@/lib/apiError'
import { formatDate, formatDateTime, humanize } from '@/lib/format'

const STAGES = ['identity', 'license', 'experience', 'skills'] as const

function BlockerText({ blocker }: { blocker: string }) {
  const { t } = useTranslation()
  if (blocker.startsWith('document_missing:')) {
    const type = blocker.slice('document_missing:'.length)
    return <>{t('applications.blockerDocumentMissing', { type: t(`docType.${type}`, { defaultValue: humanize(type) }) })}</>
  }
  if (blocker.startsWith('document_pending:')) {
    const type = blocker.slice('document_pending:'.length)
    return <>{t('applications.blockerDocumentPending', { type: t(`docType.${type}`, { defaultValue: humanize(type) }) })}</>
  }
  return <>{t(`applications.blocker_${blocker}`, { defaultValue: humanize(blocker) })}</>
}

export function ProviderApplicationDetailPage() {
  const { t, i18n } = useTranslation()
  const navigate = useVtNavigate()
  const { id = '' } = useParams()

  const { data, isLoading, isError, refetch } = useGetApplicationQuery(id)
  const [startReview, { isLoading: starting }] = useStartReviewMutation()
  const [requireInterview, { isLoading: requiring }] = useRequireInterviewMutation()
  const [approveApplication, { isLoading: approvingApp }] = useApproveApplicationMutation()
  const [rejectApplication, { isLoading: rejectingApp }] = useRejectApplicationMutation()
  const busy = starting || requiring || approvingApp || rejectingApp

  const [confirm, setConfirm] = useState<'start' | 'require' | 'approve' | null>(null)
  const [rejectOpen, setRejectOpen] = useState(false)

  const fail = (error: unknown) => {
    notify.error(apiErrorMessage(error, t('applications.actionError')))
    void refetch()
  }

  const runConfirm = async () => {
    try {
      if (confirm === 'start') {
        await startReview(id).unwrap()
        notify.success(t('applications.reviewStarted'))
      } else if (confirm === 'require') {
        await requireInterview(id).unwrap()
        notify.success(t('applications.interviewRequired'))
      } else if (confirm === 'approve') {
        await approveApplication(id).unwrap()
        notify.success(t('applications.applicationApproved'))
      }
      setConfirm(null)
    } catch (error) {
      setConfirm(null)
      fail(error)
    }
  }

  const onReject = async (reason: string) => {
    try {
      await rejectApplication({ id, rejectionReason: reason }).unwrap()
      notify.success(t('applications.applicationRejected'))
      setRejectOpen(false)
    } catch (error) {
      setRejectOpen(false)
      fail(error)
    }
  }

  if (isError) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold">{t('applications.detailTitle')}</h1>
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

  const { application, profession, requiredDocuments, verification, blockers, documents, interviews, practicalExams, serviceAccesses } = data
  const provider = application.providerId
  const user = provider?.userId ?? null
  const open = application.status === 'under_review' || application.status === 'interview_required'
  const decided = application.status === 'approved' || application.status === 'rejected'
  const professionName = profession ? (i18n.language === 'ar' ? profession.nameAr : profession.nameEn) : '—'

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{provider?.fullName ?? t('patients.unnamed')}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <ApplicationStatusBadge status={application.status} />
            <span>{professionName}</span>
            {application.submittedAt ? <span>{formatDateTime(application.submittedAt)}</span> : null}
          </p>
        </div>
        <Button variant="outline" onClick={() => void navigate('/provider-applications')}>
          {t('applications.backToQueue')}
        </Button>
      </div>

      {decided && (
        <Card>
          <CardContent className="p-4 text-sm text-muted-foreground">
            {t('applications.decidedBy', {
              status: t(`applications.status.${application.status}`),
              reviewer: application.reviewedBy?.name ?? '—',
              date: application.reviewedAt ? formatDateTime(application.reviewedAt) : '—',
            })}
            {application.rejectionReason ? `: ${application.rejectionReason}` : ''}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('applications.providerTitle')}</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-2 gap-4">
              <div>
                <dt className="text-xs text-muted-foreground">{t('applications.colProvider')}</dt>
                <dd className="text-sm font-medium">{provider?.fullName ?? t('patients.unnamed')}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">{t('applications.colProfession')}</dt>
                <dd className="text-sm font-medium">{professionName}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">{t('patients.colPhone')}</dt>
                <dd className="text-sm font-medium" dir="ltr">
                  {user?.phone ?? '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">{t('applications.email')}</dt>
                <dd className="text-sm font-medium" dir="ltr">
                  {user?.email ?? '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">{t('applications.licenseNumber')}</dt>
                <dd className="text-sm font-medium" dir="ltr">
                  {application.licenseNumber ?? '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">{t('applications.licenseExpiry')}</dt>
                <dd className="text-sm font-medium">{application.licenseExpiry ? formatDate(application.licenseExpiry) : '—'}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('applications.verificationTitle')}</CardTitle>
            <CardDescription>{t('applications.verificationDescription')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {STAGES.map((stage) => (
                <StageBadge key={stage} state={verification[stage]} label={t(`applications.stage.${stage}`)} />
              ))}
            </div>
            {requiredDocuments.length > 0 && (
              <ul className="space-y-1">
                {requiredDocuments.map((doc) => (
                  <li key={doc.documentType} className="flex items-center justify-between gap-2 text-sm">
                    <span>{t(`docType.${doc.documentType}`, { defaultValue: doc.label })}</span>
                    <DocumentStatusBadge status={doc.state} />
                  </li>
                ))}
              </ul>
            )}
            <div>
              <p className="mb-1 text-xs font-medium text-muted-foreground">{t('applications.blockersTitle')}</p>
              {blockers.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t('applications.noBlockers')}</p>
              ) : (
                <ul className="list-disc space-y-1 ps-5 text-sm">
                  {blockers.map((blocker) => (
                    <li key={blocker}>
                      <BlockerText blocker={blocker} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {!decided && (
        <Card>
          <CardContent className="flex flex-wrap items-center gap-3 p-4">
            {application.status === 'submitted' && (
              <Button disabled={busy} onClick={() => setConfirm('start')}>
                {t('applications.startReview')}
              </Button>
            )}
            {application.status === 'under_review' && (
              <Button disabled={busy} onClick={() => setConfirm('require')}>
                {t('applications.requireInterview')}
              </Button>
            )}
            {application.status === 'interview_required' && (
              <Button variant="positive" disabled={busy} onClick={() => setConfirm('approve')}>
                {t('applications.approveApplication')}
              </Button>
            )}
            {open && (
              <Button variant="negative" disabled={busy} onClick={() => setRejectOpen(true)}>
                {t('applications.rejectApplication')}
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      <DocumentsCard applicationId={id} documents={documents} editable={open} refetch={() => void refetch()} />

      <div className="grid gap-6 lg:grid-cols-2">
        <AssessmentSection
          kind="interview"
          applicationId={id}
          items={interviews}
          editable={application.status === 'interview_required'}
          refetch={() => void refetch()}
        />
        <AssessmentSection
          kind="exam"
          applicationId={id}
          items={practicalExams}
          editable={application.status === 'interview_required'}
          refetch={() => void refetch()}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t('applications.servicesTitle')}</CardTitle>
          <CardDescription>{t('applications.servicesDescription')}</CardDescription>
        </CardHeader>
        <CardContent>
          {serviceAccesses.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t('applications.noServices')}</p>
          ) : (
            <ul className="divide-y">
              {serviceAccesses.map((access) => (
                <li key={access.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <span className="font-medium">{access.catalog?.nameAr ?? access.catalog?.code ?? '—'}</span>
                  <span className="flex items-center gap-3 text-muted-foreground">
                    <span>{t(`accessStatus.${access.status}`)}</span>
                    <span>{formatDateTime(access.requestedAt)}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(openState) => {
          if (!openState) setConfirm(null)
        }}
        title={t(`applications.confirmTitle_${confirm ?? 'start'}`)}
        body={t(`applications.confirmBody_${confirm ?? 'start'}`)}
        confirmLabel={
          confirm === 'start'
            ? t('applications.startReview')
            : confirm === 'require'
              ? t('applications.requireInterview')
              : t('applications.approveApplication')
        }
        busy={busy}
        onConfirm={() => void runConfirm()}
      />

      <ReasonDialog
        open={rejectOpen}
        onOpenChange={setRejectOpen}
        title={t('applications.rejectAppTitle')}
        body={t('applications.rejectAppBody')}
        confirmLabel={t('applications.rejectApplication')}
        busy={busy}
        onConfirm={(reason) => void onReject(reason)}
      />
    </div>
  )
}
