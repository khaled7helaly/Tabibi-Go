/**
 * src/components/providers/DocumentsCard.tsx
 * ------------------------------------------------------------------
 * The documents of an application, each reviewed on its own. A decision is
 * one-way (an approved document cannot go back) and audited, so both buttons
 * get a confirm step and the reject needs a 5-500 character reason the provider
 * reads. Editable only while the application is under_review or
 * interview_required; a pending document blocks requiring the interview.
 */

import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { notify } from '@/lib/notify'

import { ConfirmDialog } from '@/components/providers/ConfirmDialog'
import { ReasonDialog } from '@/components/providers/ReasonDialog'
import { DocumentStatusBadge } from '@/components/providers/provider-badges'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import {
  useApproveDocumentMutation,
  useRejectDocumentMutation,
  type ProviderDocumentItem,
} from '@/features/providers/providersApi'
import { apiErrorMessage } from '@/lib/apiError'
import { formatDateTime, humanize } from '@/lib/format'

export function DocumentsCard({
  applicationId,
  documents,
  editable,
  refetch,
}: {
  applicationId: string
  documents: ProviderDocumentItem[]
  editable: boolean
  refetch: () => void
}) {
  const { t } = useTranslation()
  const [approveDocument, { isLoading: approving }] = useApproveDocumentMutation()
  const [rejectDocument, { isLoading: rejecting }] = useRejectDocumentMutation()
  const busy = approving || rejecting

  const [approveTarget, setApproveTarget] = useState<ProviderDocumentItem | null>(null)
  const [rejectTarget, setRejectTarget] = useState<ProviderDocumentItem | null>(null)

  const fail = (error: unknown) => {
    notify.error(apiErrorMessage(error, t('applications.actionError')))
    refetch()
  }

  const onApprove = async () => {
    if (!approveTarget) return
    try {
      await approveDocument({ id: applicationId, docId: approveTarget._id }).unwrap()
      notify.success(t('applications.docApproved'))
      setApproveTarget(null)
    } catch (error) {
      setApproveTarget(null)
      fail(error)
    }
  }

  const onReject = async (reason: string) => {
    if (!rejectTarget) return
    try {
      await rejectDocument({ id: applicationId, docId: rejectTarget._id, rejectionReason: reason }).unwrap()
      notify.success(t('applications.docRejected'))
      setRejectTarget(null)
    } catch (error) {
      setRejectTarget(null)
      fail(error)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{t('applications.documentsTitle')}</CardTitle>
        <CardDescription>{t('applications.documentsDescription')}</CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        {documents.length === 0 ? (
          <p className="px-6 pb-6 text-sm text-muted-foreground">{t('applications.noDocuments')}</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('applications.colType')}</TableHead>
                <TableHead>{t('applications.colFile')}</TableHead>
                <TableHead>{t('patients.colStatus')}</TableHead>
                <TableHead>{t('applications.colReviewed')}</TableHead>
                {editable && <TableHead className="text-end">{t('applications.colActions')}</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {documents.map((doc) => (
                <TableRow key={doc._id}>
                  <TableCell className="font-medium">{t(`docType.${doc.documentType}`, { defaultValue: humanize(doc.documentType) })}</TableCell>
                  <TableCell>
                    <a href={doc.fileUrl} target="_blank" rel="noreferrer" className="text-primary underline" dir="ltr">
                      {doc.fileName}
                    </a>
                    {doc.rejectionReason ? (
                      <p className="mt-1 text-xs text-muted-foreground">{doc.rejectionReason}</p>
                    ) : null}
                  </TableCell>
                  <TableCell>
                    <DocumentStatusBadge status={doc.status} />
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {doc.reviewedAt ? (
                      <>
                        {formatDateTime(doc.reviewedAt)}
                        {doc.reviewedBy?.name ? ` · ${doc.reviewedBy.name}` : ''}
                      </>
                    ) : (
                      '—'
                    )}
                  </TableCell>
                  {editable && (
                    <TableCell className="text-end">
                      {doc.status === 'pending' ? (
                        <span className="flex justify-end gap-2">
                          <Button variant="outline" size="sm" disabled={busy} onClick={() => setApproveTarget(doc)}>
                            {t('applications.approve')}
                          </Button>
                          <Button variant="negative" size="sm" disabled={busy} onClick={() => setRejectTarget(doc)}>
                            {t('applications.reject')}
                          </Button>
                        </span>
                      ) : (
                        '—'
                      )}
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>

      <ConfirmDialog
        open={approveTarget !== null}
        onOpenChange={(open) => {
          if (!open) setApproveTarget(null)
        }}
        title={t('applications.approveDocTitle')}
        body={t('applications.approveDocBody')}
        confirmLabel={t('applications.approve')}
        busy={busy}
        onConfirm={() => void onApprove()}
      />

      <ReasonDialog
        open={rejectTarget !== null}
        onOpenChange={(open) => {
          if (!open) setRejectTarget(null)
        }}
        title={t('applications.rejectDocTitle')}
        body={t('applications.rejectDocBody')}
        confirmLabel={t('applications.reject')}
        busy={busy}
        onConfirm={(reason) => void onReject(reason)}
      />
    </Card>
  )
}
