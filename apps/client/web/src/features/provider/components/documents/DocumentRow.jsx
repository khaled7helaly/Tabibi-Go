'use client';

import { useState } from 'react';
import { CircleCheck, Eye, FileText, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Alert } from '@/components/ui/Alert';
import { Button, buttonVariants } from '@/components/ui/Button';
import { tokens } from '@/components/ui/tokens';
import { cn } from '@/lib/utils/cn';
import { providerApi } from '../../api/provider-api';
import { DOCUMENT_STATUS, STATUS_TONE } from '../../constants/statuses';
import { useDeleteDocument, useUploadDocument } from '../../hooks/useDocuments';
import { prepareUpload } from '../../lib/compress-image';
import { providerErrorMessage } from '../../lib/error-message';
import { Sheet } from '../common/Sheet';
import { StatusBadge } from '../common/StatusBadge';
import { UploadButtons } from './UploadButtons';

/** One required document: status, rejection reason, upload with progress, view and delete. */
export function DocumentRow({ requirement, readOnly = false }) {
  const t = useTranslations('provider.documents');
  const tp = useTranslations('provider');
  const upload = useUploadDocument();
  const remove = useDeleteDocument();
  const [progress, setProgress] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const typeKey = `types.${requirement.type}`;
  const label = t.has(`${typeKey}.label`) ? t(`${typeKey}.label`) : requirement.label;
  const hint = t.has(`${typeKey}.hint`) ? t(`${typeKey}.hint`) : requirement.description;
  const status = requirement.status ?? DOCUMENT_STATUS.MISSING;
  const hasFile = Boolean(requirement.documentId);
  const busy = upload.isPending || remove.isPending;
  const canChange = !readOnly && status !== DOCUMENT_STATUS.APPROVED;

  async function onFile(file) {
    try {
      const prepared = await prepareUpload(file);
      setProgress(0);
      await upload.mutateAsync({ type: requirement.type, file: prepared, onProgress: setProgress });
      toast.success(t('uploaded', { name: label }));
    } catch (error) {
      toast.error(providerErrorMessage(error, tp));
    } finally {
      setProgress(null);
    }
  }

  function onDelete() {
    remove.mutate(requirement.documentId, {
      onSuccess: () => {
        setConfirmOpen(false);
        toast.success(t('deleted'));
      },
      onError: (error) => toast.error(providerErrorMessage(error, tp)),
    });
  }

  return (
    <li className="flex gap-3.5 py-4 first:pt-0 last:pb-0">
      <span
        aria-hidden="true"
        className={cn(
          'flex size-10 shrink-0 items-center justify-center rounded-[10px]',
          status === DOCUMENT_STATUS.APPROVED ? cn(tokens.fillSuccessSoft, tokens.textSuccess) : cn(tokens.surfaceAlt, tokens.textSecondary),
        )}
      >
        {status === DOCUMENT_STATUS.APPROVED ? (
          <CircleCheck className="size-5" strokeWidth={1.75} />
        ) : (
          <FileText className="size-5" strokeWidth={1.75} />
        )}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className={cn('text-sm leading-5 font-semibold', tokens.text)}>
            {label}
            {requirement.required ? null : <span className={cn('ms-1 font-normal', tokens.textMuted)}>({t('optional')})</span>}
          </p>
          <StatusBadge tone={STATUS_TONE.document[status] ?? 'neutral'}>{t(`status.${status}`)}</StatusBadge>
        </div>
        {hint ? <p className={cn('mt-0.5 text-sm leading-5', tokens.textSecondary)}>{hint}</p> : null}

        {status === DOCUMENT_STATUS.REJECTED && requirement.rejectionReason ? (
          <Alert tone="error" className="mt-2.5">
            {t('rejectedReason', { reason: requirement.rejectionReason })}
          </Alert>
        ) : null}

        {progress !== null ? (
          <div className="mt-3" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-label={t('uploading', { name: label })}>
            <div className={cn('h-1.5 overflow-hidden rounded-full', tokens.progressTrack)}>
              <div className={cn('h-full rounded-full transition-[width]', tokens.progressValue)} style={{ width: `${progress}%` }} />
            </div>
            <p className={cn('mt-1 text-xs tabular-nums', tokens.textMuted)}>{t('uploadingPercent', { percent: progress })}</p>
          </div>
        ) : (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {canChange ? <UploadButtons onFile={onFile} disabled={busy} replace={hasFile} label={label} /> : null}
            {hasFile ? (
              <a
                href={providerApi.documentUrl(requirement.documentId)}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ variant: 'ghost', size: 'sm' })}
              >
                <Eye aria-hidden="true" className="size-4" strokeWidth={1.75} />
                <span>
                  {t('view')}
                  <span className="sr-only"> — {label}</span>
                </span>
              </a>
            ) : null}
            {hasFile && canChange ? (
              <Button variant="ghost" size="sm" disabled={busy} onClick={() => setConfirmOpen(true)}>
                <Trash2 aria-hidden="true" className="size-4" strokeWidth={1.75} />
                <span>
                  {t('delete')}
                  <span className="sr-only"> — {label}</span>
                </span>
              </Button>
            ) : null}
          </div>
        )}
      </div>

      <Sheet
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={t('deleteTitle')}
        description={t('deleteBody', { name: label })}
        closeLabel={tp('actions.close')}
        footer={
          <>
            <Button variant="secondary" size="md" onClick={() => setConfirmOpen(false)}>
              {tp('actions.cancel')}
            </Button>
            <Button variant="ink" size="md" loading={remove.isPending} onClick={onDelete}>
              {t('delete')}
            </Button>
          </>
        }
      />
    </li>
  );
}
