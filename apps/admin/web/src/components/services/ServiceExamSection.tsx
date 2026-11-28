/**
 * src/components/services/ServiceExamSection.tsx
 * ------------------------------------------------------------------
 * The practical exams of ONE service access (serviceAccessService.js): schedule
 * (only when the catalog asks for an exam and none is scheduled now), edit the
 * scheduled slot in place, cancel it, and mark it completed with its checklist.
 * Unlike the application assessments there is no time rule for completing and
 * no result buttons: the result is computed from the checklist. A failed exam
 * rejects the whole request in the same step (the dialog warns about it).
 * Every mutation can answer 400/409: the server's message is toasted and the
 * screen refetches.
 */

import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { notify } from '@/lib/notify'

import { ConfirmDialog } from '@/components/providers/ConfirmDialog'
import { ScheduleDialog, type ScheduleFormValues } from '@/components/providers/ScheduleDialog'
import { AssessmentResultBadge, AssessmentStatusBadge } from '@/components/providers/provider-badges'
import { CompleteExamDialog } from '@/components/services/CompleteExamDialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  useCancelServiceExamMutation,
  useCompleteServiceExamMutation,
  useScheduleServiceExamMutation,
  useUpdateServiceExamMutation,
  type ServiceExamItem,
} from '@/features/services/servicesApi'
import { apiErrorMessage } from '@/lib/apiError'
import { formatDateTime } from '@/lib/format'

export function ServiceExamSection({
  accessId,
  exams,
  canSchedule,
  onChanged,
}: {
  accessId: string
  exams: ServiceExamItem[]
  /** True while the request is open, the catalog needs an exam, and none is scheduled. */
  canSchedule: boolean
  onChanged: () => void
}) {
  const { t } = useTranslation()
  const [scheduleExam, { isLoading: scheduling }] = useScheduleServiceExamMutation()
  const [updateExam, { isLoading: updating }] = useUpdateServiceExamMutation()
  const [completeExam, { isLoading: completing }] = useCompleteServiceExamMutation()
  const [cancelExam, { isLoading: cancelling }] = useCancelServiceExamMutation()
  const busy = scheduling || updating || completing || cancelling

  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [editExam, setEditExam] = useState<ServiceExamItem | null>(null)
  const [cancelTarget, setCancelTarget] = useState<ServiceExamItem | null>(null)
  const [completeTarget, setCompleteTarget] = useState<ServiceExamItem | null>(null)

  const fail = (error: unknown) => {
    notify.error(apiErrorMessage(error, t('serviceAccess.actionError')))
    onChanged()
  }

  const toPayload = (values: ScheduleFormValues) => ({
    examType: values.type,
    scheduledAt: values.scheduledAt,
    description: values.description,
    meetingUrl: values.meetingUrl,
    location: values.location,
  })

  const onSchedule = async (values: ScheduleFormValues) => {
    try {
      await scheduleExam({ id: accessId, payload: toPayload(values) }).unwrap()
      notify.success(t('serviceAccess.examScheduled'))
      setScheduleOpen(false)
    } catch (error) {
      setScheduleOpen(false)
      fail(error)
    }
  }

  const onEdit = async (values: ScheduleFormValues) => {
    if (!editExam) return
    try {
      await updateExam({ id: accessId, examId: editExam.id, payload: toPayload(values) }).unwrap()
      notify.success(t('serviceAccess.examUpdated'))
      setEditExam(null)
    } catch (error) {
      setEditExam(null)
      fail(error)
    }
  }

  const onCancel = async () => {
    if (!cancelTarget) return
    try {
      await cancelExam({ id: accessId, examId: cancelTarget.id }).unwrap()
      notify.success(t('serviceAccess.examCancelled'))
      setCancelTarget(null)
    } catch (error) {
      setCancelTarget(null)
      fail(error)
    }
  }

  const onComplete = async (checklist: boolean[], notes?: string) => {
    if (!completeTarget) return
    try {
      await completeExam({ id: accessId, examId: completeTarget.id, payload: { checklist, notes } }).unwrap()
      notify.success(t('serviceAccess.examCompleted'))
      setCompleteTarget(null)
    } catch (error) {
      setCompleteTarget(null)
      fail(error)
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle className="text-base">{t('serviceAccess.examsTitle')}</CardTitle>
          <CardDescription>{t('serviceAccess.examsDescription')}</CardDescription>
        </div>
        {canSchedule && (
          <Button size="sm" disabled={busy} onClick={() => setScheduleOpen(true)}>
            {t('serviceAccess.schedule')}
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {exams.length === 0 && <p className="text-sm text-muted-foreground">{t('serviceAccess.noExams')}</p>}
        {exams.map((exam) => (
          <div key={exam.id} className="space-y-2 rounded-md border p-4">
            <div className="flex flex-wrap items-center gap-2">
              <AssessmentStatusBadge status={exam.status} />
              <AssessmentResultBadge result={exam.result} />
              <span className="text-sm font-medium">{t(`applications.${exam.examType}`)}</span>
              <span className="text-sm text-muted-foreground">{formatDateTime(exam.scheduledAt)}</span>
            </div>
            {exam.meetingUrl && (
              <p className="text-sm" dir="ltr">
                <a className="text-primary underline" href={exam.meetingUrl} target="_blank" rel="noreferrer">
                  {exam.meetingUrl}
                </a>
              </p>
            )}
            {exam.location && <p className="text-sm">{exam.location}</p>}
            {exam.description && <p className="text-sm text-muted-foreground">{exam.description}</p>}
            {exam.checklist.length > 0 && (
              <ul className="space-y-1">
                {exam.checklist.map((line, index) => (
                  <li key={index} className="flex items-center justify-between gap-2 text-sm">
                    <span>{line.item}</span>
                    <span className="text-xs text-muted-foreground">
                      {line.passed === null
                        ? t('assessment.result.pending')
                        : line.passed
                          ? t('assessment.result.passed')
                          : t('assessment.result.failed')}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {exam.notes && (
              <p className="text-xs text-muted-foreground">
                {t('applications.notesLabel')}: {exam.notes}
              </p>
            )}
            {exam.status === 'scheduled' && (
              <div className="flex flex-wrap gap-2 pt-1">
                <Button size="sm" variant="outline" disabled={busy} onClick={() => setEditExam(exam)}>
                  {t('serviceAccess.edit')}
                </Button>
                <Button size="sm" disabled={busy} onClick={() => setCompleteTarget(exam)}>
                  {t('serviceAccess.complete')}
                </Button>
                <Button size="sm" variant="negative" disabled={busy} onClick={() => setCancelTarget(exam)}>
                  {t('serviceAccess.cancel')}
                </Button>
              </div>
            )}
          </div>
        ))}

        <ScheduleDialog
          open={scheduleOpen}
          onOpenChange={setScheduleOpen}
          title={t('serviceAccess.scheduleTitle')}
          body={t('serviceAccess.scheduleBody')}
          busy={scheduling}
          onSubmit={(values) => void onSchedule(values)}
        />
        <ScheduleDialog
          open={editExam !== null}
          onOpenChange={(open) => {
            if (!open) setEditExam(null)
          }}
          title={t('serviceAccess.editTitle')}
          body={t('serviceAccess.editBody')}
          busy={updating}
          initial={
            editExam
              ? {
                  type: editExam.examType,
                  scheduledAt: editExam.scheduledAt,
                  description: editExam.description ?? undefined,
                  meetingUrl: editExam.meetingUrl ?? undefined,
                  location: editExam.location ?? undefined,
                }
              : undefined
          }
          onSubmit={(values) => void onEdit(values)}
        />
        <ConfirmDialog
          open={cancelTarget !== null}
          onOpenChange={(open) => {
            if (!open) setCancelTarget(null)
          }}
          title={t('serviceAccess.cancelTitle')}
          body={t('serviceAccess.cancelBody')}
          confirmLabel={t('serviceAccess.cancel')}
          destructive
          busy={cancelling}
          onConfirm={() => void onCancel()}
        />
        <CompleteExamDialog
          open={completeTarget !== null}
          onOpenChange={(open) => {
            if (!open) setCompleteTarget(null)
          }}
          exam={completeTarget}
          busy={completing}
          onSubmit={(checklist, notes) => void onComplete(checklist, notes)}
        />
      </CardContent>
    </Card>
  )
}
