/**
 * src/components/providers/AssessmentSection.tsx
 * ------------------------------------------------------------------
 * The interviews or the practical exams card of an application (the two work the
 * same, assessmentService.js). Schedule, reschedule, cancel, mark completed,
 * record the result, staff notes. Everything is only editable while the
 * application is interview_required; a FAILED interview rejects the whole
 * application in one transaction, so that button carries an extra warning.
 * Every action can answer 400/409: the server's message is toasted and the
 * detail refetches.
 */

import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { notify } from '@/lib/notify'

import { ConfirmDialog } from '@/components/providers/ConfirmDialog'
import { ScheduleDialog, type ScheduleFormValues } from '@/components/providers/ScheduleDialog'
import { AssessmentResultBadge, AssessmentStatusBadge } from '@/components/providers/provider-badges'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import {
  useRescheduleExamMutation,
  useRescheduleInterviewMutation,
  useScheduleExamMutation,
  useScheduleInterviewMutation,
  useUpdateExamMutation,
  useUpdateInterviewMutation,
  type AssessmentItem,
  type InterviewItem,
  type PracticalExamItem,
} from '@/features/providers/providersApi'
import { apiErrorMessage } from '@/lib/apiError'
import { formatDateTime } from '@/lib/format'

type Kind = 'interview' | 'exam'

type PendingAction =
  | { action: 'complete'; item: AssessmentItem }
  | { action: 'cancel'; item: AssessmentItem }
  | { action: 'pass'; item: AssessmentItem }
  | { action: 'fail'; item: AssessmentItem }
  | null

export function AssessmentSection({
  kind,
  applicationId,
  items,
  editable,
  refetch,
}: {
  kind: Kind
  applicationId: string
  items: (InterviewItem | PracticalExamItem)[]
  editable: boolean
  refetch: () => void
}) {
  const { t } = useTranslation()

  const [scheduleInterview, { isLoading: schedulingI }] = useScheduleInterviewMutation()
  const [updateInterview, { isLoading: updatingI }] = useUpdateInterviewMutation()
  const [rescheduleInterview, { isLoading: reschedulingI }] = useRescheduleInterviewMutation()
  const [scheduleExam, { isLoading: schedulingE }] = useScheduleExamMutation()
  const [updateExam, { isLoading: updatingE }] = useUpdateExamMutation()
  const [rescheduleExam, { isLoading: reschedulingE }] = useRescheduleExamMutation()

  const schedule = kind === 'interview' ? scheduleInterview : scheduleExam
  const update = kind === 'interview' ? updateInterview : updateExam
  const reschedule = kind === 'interview' ? rescheduleInterview : rescheduleExam
  const busy = schedulingI || updatingI || reschedulingI || schedulingE || updatingE || reschedulingE

  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [rescheduleTarget, setRescheduleTarget] = useState<AssessmentItem | null>(null)
  const [notesTarget, setNotesTarget] = useState<AssessmentItem | null>(null)
  const [notes, setNotes] = useState('')
  const [pending, setPending] = useState<PendingAction>(null)

  const fail = (error: unknown) => {
    notify.error(apiErrorMessage(error, t('applications.actionError')))
    refetch()
  }

  const onSchedule = async (values: ScheduleFormValues) => {
    const payload =
      kind === 'interview'
        ? { interviewType: values.type, scheduledAt: values.scheduledAt, description: values.description, meetingUrl: values.meetingUrl, location: values.location }
        : { examType: values.type, scheduledAt: values.scheduledAt, description: values.description, meetingUrl: values.meetingUrl, location: values.location }
    try {
      await schedule({ id: applicationId, payload } as never).unwrap()
      notify.success(t(`applications.${kind}Scheduled`))
      setScheduleOpen(false)
    } catch (error) {
      fail(error)
    }
  }

  const onReschedule = async (values: ScheduleFormValues) => {
    if (!rescheduleTarget) return
    try {
      await reschedule({
        id: applicationId,
        itemId: rescheduleTarget._id,
        payload: {
          scheduledAt: values.scheduledAt,
          description: values.description,
          meetingUrl: values.meetingUrl,
          location: values.location,
        },
      }).unwrap()
      notify.success(t(`applications.${kind}Rescheduled`))
      setRescheduleTarget(null)
    } catch (error) {
      fail(error)
    }
  }

  const runPending = async () => {
    if (!pending) return
    const payload =
      pending.action === 'complete'
        ? { status: 'completed' as const }
        : pending.action === 'cancel'
          ? { status: 'cancelled' as const }
          : pending.action === 'pass'
            ? { result: 'passed' as const }
            : { result: 'failed' as const }
    try {
      await update({ id: applicationId, itemId: pending.item._id, payload }).unwrap()
      notify.success(t(`applications.${kind}Updated`))
      setPending(null)
    } catch (error) {
      setPending(null)
      fail(error)
    }
  }

  const saveNotes = async () => {
    if (!notesTarget) return
    try {
      await update({ id: applicationId, itemId: notesTarget._id, payload: { notes: notes.trim() } }).unwrap()
      notify.success(t(`applications.${kind}Updated`))
      setNotesTarget(null)
    } catch (error) {
      fail(error)
    }
  }

  const confirmContent = (() => {
    if (!pending) return { title: '', body: '', label: '', destructive: false }
    if (pending.action === 'complete')
      return {
        title: t(`applications.completeTitle_${kind}`),
        body: t('applications.completeBody'),
        label: t('applications.markCompleted'),
        destructive: false,
      }
    if (pending.action === 'cancel')
      return {
        title: t(`applications.cancelTitle_${kind}`),
        body: t('applications.cancelBody'),
        label: t('applications.cancelAssessment'),
        destructive: true,
      }
    if (pending.action === 'pass')
      return {
        title: t(`applications.passTitle_${kind}`),
        body: t('applications.passBody'),
        label: t('applications.passResult'),
        destructive: false,
      }
    return {
      title: t(`applications.failTitle_${kind}`),
      body: kind === 'interview' ? t('applications.failInterviewBody') : t('applications.failExamBody'),
      label: t('applications.failResult'),
      destructive: true,
    }
  })()

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <div>
          <CardTitle className="text-base">{t(`applications.${kind}sTitle`)}</CardTitle>
          <CardDescription>{t(`applications.${kind}sDescription`)}</CardDescription>
        </div>
        {editable && (
          <Button variant="outline" size="sm" disabled={busy} onClick={() => setScheduleOpen(true)}>
            {t('applications.schedule')}
          </Button>
        )}
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t(`applications.no${kind === 'interview' ? 'Interviews' : 'Exams'}`)}</p>
        ) : (
          <ul className="divide-y">
            {items.map((item) => {
              const type = kind === 'interview' ? (item as InterviewItem).interviewType : (item as PracticalExamItem).examType
              // The "only after its scheduled time" rule is checked at click time (it is time-dependent)
              const tryComplete = () => {
                if (new Date(item.scheduledAt).getTime() > Date.now()) {
                  notify.error(t('applications.completeTooEarly'))
                  return
                }
                setPending({ action: 'complete', item })
              }
              return (
                <li key={item._id} className="space-y-2 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-medium">{formatDateTime(item.scheduledAt)}</span>
                      <AssessmentStatusBadge status={item.status} />
                      <AssessmentResultBadge result={item.result} />
                      <span className="text-muted-foreground">{t(`applications.${type}`)}</span>
                    </div>
                    {editable && (item.status === 'scheduled' || (item.status === 'completed' && item.result === 'pending')) && (
                      <div className="flex flex-wrap gap-2">
                        {item.status === 'scheduled' && (
                          <>
                            <Button variant="outline" size="sm" disabled={busy} title={t('applications.completeTooEarly')} onClick={tryComplete}>
                              {t('applications.markCompleted')}
                            </Button>
                            <Button variant="outline" size="sm" disabled={busy} onClick={() => setRescheduleTarget(item)}>
                              {t('applications.reschedule')}
                            </Button>
                            <Button variant="negative" size="sm" disabled={busy} onClick={() => setPending({ action: 'cancel', item })}>
                              {t('applications.cancelAssessment')}
                            </Button>
                          </>
                        )}
                        {item.status === 'completed' && item.result === 'pending' && (
                          <>
                            <Button variant="outline" size="sm" disabled={busy} onClick={() => setPending({ action: 'pass', item })}>
                              {t('applications.passResult')}
                            </Button>
                            <Button variant="negative" size="sm" disabled={busy} onClick={() => setPending({ action: 'fail', item })}>
                              {t('applications.failResult')}
                            </Button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {type === 'online' ? (
                      <a href={item.meetingUrl} target="_blank" rel="noreferrer" className="text-primary underline" dir="ltr">
                        {item.meetingUrl}
                      </a>
                    ) : (
                      item.location
                    )}
                    {item.description ? ` · ${item.description}` : ''}
                  </p>
                  {item.notes && <p className="text-xs text-muted-foreground">{t('applications.notesLabel')}: {item.notes}</p>}
                  {editable && (
                    <Button
                      variant="link"
                      size="sm"
                      className="h-auto p-0 text-xs"
                      onClick={() => {
                        setNotesTarget(item)
                        setNotes(item.notes ?? '')
                      }}
                    >
                      {t('applications.notes')}
                    </Button>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>

      <ScheduleDialog
        open={scheduleOpen}
        onOpenChange={setScheduleOpen}
        title={t(`applications.scheduleTitle_${kind}`)}
        body={t('applications.scheduleBody')}
        busy={busy}
        onSubmit={(values) => void onSchedule(values)}
      />

      <ScheduleDialog
        open={rescheduleTarget !== null}
        onOpenChange={(open) => {
          if (!open) setRescheduleTarget(null)
        }}
        title={t(`applications.rescheduleTitle_${kind}`)}
        body={t('applications.rescheduleBody')}
        busy={busy}
        initial={
          rescheduleTarget
            ? {
                type: kind === 'interview' ? (rescheduleTarget as InterviewItem).interviewType : (rescheduleTarget as PracticalExamItem).examType,
                scheduledAt: rescheduleTarget.scheduledAt,
                description: rescheduleTarget.description,
                meetingUrl: rescheduleTarget.meetingUrl,
                location: rescheduleTarget.location,
              }
            : undefined
        }
        onSubmit={(values) => void onReschedule(values)}
      />

      <Dialog
        open={notesTarget !== null}
        onOpenChange={(open) => {
          if (!open) setNotesTarget(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('applications.notesTitle')}</DialogTitle>
          </DialogHeader>
          <Textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={4} maxLength={2000} />
          <DialogFooter>
            <Button variant="outline" disabled={busy} onClick={() => setNotesTarget(null)}>
              {t('common.cancel')}
            </Button>
            <Button disabled={busy} onClick={() => void saveNotes()}>
              {t('common.save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open) setPending(null)
        }}
        title={confirmContent.title}
        body={confirmContent.body}
        confirmLabel={confirmContent.label}
        destructive={confirmContent.destructive}
        busy={busy}
        onConfirm={() => void runPending()}
      />
    </Card>
  )
}
