/**
 * src/features/patients/components/PatientVerificationDetail.tsx
 * ------------------------------------------------------------------
 * Full decision view for a single identity verification: the submitted photos, the patient and
 * account details, the decision metadata, and the patient's other submissions. Pending items can
 * be approved or rejected from here.
 */

'use client';

import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { ArrowLeft, CheckCircle, XCircle, AlertCircle, FileImage, User as UserIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { queryErrorMessage } from '@/lib/queryError';
import { getGenderLabel, getVerificationStatusBadgeClass, useVerificationDetail } from '../hooks/usePatients';
import type { VerificationActionResult } from '../types';

interface PatientVerificationDetailProps {
  verificationId: string;
  onClose: () => void;
  onApprove: (id: string) => Promise<VerificationActionResult>;
  onReject: (id: string, reason: string) => Promise<VerificationActionResult>;
}

export function PatientVerificationDetail({
  verificationId,
  onClose,
  onApprove,
  onReject,
}: PatientVerificationDetailProps) {
  const { verification, patient, user, history, isLoading, error, refetch } = useVerificationDetail(verificationId);
  const [isRejecting, setIsRejecting] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [submittingAction, setSubmittingAction] = useState<'approve' | 'reject' | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const reasonLength = rejectionReason.trim().length;
  const isSubmitting = submittingAction !== null;

  const handleApprove = async () => {
    if (!verification || isSubmitting) return;
    setSubmittingAction('approve');
    setActionError(null);
    try {
      const result = await onApprove(verification.id);
      if (result.success) {
        onClose();
      } else {
        setActionError(result.error ?? 'Failed to approve verification');
      }
    } catch (approveError) {
      setActionError(queryErrorMessage(approveError, 'Failed to approve verification'));
    } finally {
      setSubmittingAction(null);
    }
  };

  const handleReject = async () => {
    if (!verification || isSubmitting || reasonLength < 5 || reasonLength > 500) return;
    setSubmittingAction('reject');
    setActionError(null);
    try {
      const result = await onReject(verification.id, rejectionReason.trim());
      if (result.success) {
        setIsRejecting(false);
        setRejectionReason('');
        onClose();
      } else {
        setActionError(result.error ?? 'Failed to reject verification');
      }
    } catch (rejectError) {
      setActionError(queryErrorMessage(rejectError, 'Failed to reject verification'));
    } finally {
      setSubmittingAction(null);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-64 flex-col items-center justify-center gap-3 text-center" role="alert">
        <AlertCircle className="h-8 w-8 text-destructive" />
        <div>
          <h3 className="text-lg font-semibold">Unable to load verification</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {queryErrorMessage(error, 'Failed to load verification')}
          </p>
        </div>
        <Button variant="outline" onClick={() => void refetch()}>Retry</Button>
      </div>
    );
  }

  if (!verification) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-2 text-muted-foreground">
        <AlertCircle className="h-8 w-8" />
        <p>Verification not found.</p>
      </div>
    );
  }

  const isPending = verification.status === 'pending';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Back">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h3 className="text-2xl font-bold">{patient?.fullName || 'Unknown patient'}</h3>
            <p className="text-sm text-muted-foreground">
              Submitted {format(parseISO(verification.createdAt), 'PPp')}
            </p>
          </div>
          <Badge className={getVerificationStatusBadgeClass(verification.status)}>
            {verification.status.charAt(0).toUpperCase() + verification.status.slice(1)}
          </Badge>
        </div>
        {isPending && !isRejecting && (
          <div className="flex items-center gap-2">
            <Button onClick={handleApprove} disabled={isSubmitting}>
              <CheckCircle className="me-2 h-4 w-4" aria-hidden="true" />
              {submittingAction === 'approve' ? 'Approving…' : 'Approve'}
            </Button>
            <Button variant="destructive" onClick={() => setIsRejecting(true)} disabled={isSubmitting}>
              <XCircle className="mr-2 h-4 w-4" />
              Reject
            </Button>
          </div>
        )}
      </div>

      {actionError && (
        <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive" role="alert">
          {actionError}
        </div>
      )}

      {/* Reject form */}
      {isRejecting && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 space-y-3">
          <Label htmlFor="verificationRejectionReason" className="text-sm font-medium">
            Rejection reason (the patient will see this)
          </Label>
          <Textarea
            id="verificationRejectionReason"
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            placeholder="Explain why the verification is being rejected…"
            rows={3}
            maxLength={500}
            aria-describedby="verificationRejectionReasonHelp"
          />
          <p id="verificationRejectionReasonHelp" className="text-xs text-muted-foreground">
            Use 5–500 characters. {reasonLength}/500
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setIsRejecting(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleReject}
              disabled={isSubmitting || reasonLength < 5}
            >
              {submittingAction === 'reject' ? 'Rejecting…' : 'Confirm rejection'}
            </Button>
          </div>
        </div>
      )}

      {/* Patient + account */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <UserIcon className="h-4 w-4" />
            Patient
          </div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            <dt className="text-muted-foreground">Full name</dt>
            <dd className="font-medium">{patient?.fullName || '—'}</dd>
            <dt className="text-muted-foreground">Date of birth</dt>
            <dd>{patient?.dateOfBirth ? format(parseISO(patient.dateOfBirth), 'PP') : '—'}</dd>
            <dt className="text-muted-foreground">Gender</dt>
            <dd>{getGenderLabel(patient?.gender ?? null)}</dd>
            <dt className="text-muted-foreground">Governorate</dt>
            <dd>{patient?.location.governorate || '—'}</dd>
            <dt className="text-muted-foreground">Area</dt>
            <dd>{patient?.location.area || '—'}</dd>
            <dt className="text-muted-foreground">Identity status</dt>
            <dd>
              {patient ? (
                <Badge variant="outline" className="capitalize">
                  {patient.identityStatus}
                </Badge>
              ) : (
                '—'
              )}
            </dd>
          </dl>
        </section>

        <section className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <FileImage className="h-4 w-4" />
            Account & decision
          </div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            <dt className="text-muted-foreground">Phone</dt>
            <dd className="font-mono">{user?.phoneMasked || '—'}</dd>
            <dt className="text-muted-foreground">Account active</dt>
            <dd>{user ? (user.isActive ? 'Yes' : 'No') : '—'}</dd>
            <dt className="text-muted-foreground">Reviewed at</dt>
            <dd>{verification.reviewedAt ? format(parseISO(verification.reviewedAt), 'PPp') : '—'}</dd>
            <dt className="text-muted-foreground">Reviewed by</dt>
            <dd>{verification.reviewedBy?.name || '—'}</dd>
          </dl>
          {verification.rejectionReason && (
            <div className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm">
              <p className="text-xs font-medium text-destructive">Rejection reason</p>
              <p className="mt-1">{verification.rejectionReason}</p>
            </div>
          )}
        </section>
      </div>

      <Separator />

      {/* Submitted photos */}
      <section className="space-y-3">
        <h3 className="text-sm font-semibold">Submitted documents</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <figure className="space-y-2">
            <figcaption className="text-xs text-muted-foreground">ID document</figcaption>
            <a
              href={verification.idDocumentUrl}
              target="_blank"
              rel="noreferrer"
              className="block overflow-hidden rounded-lg border"
            >
              <img
                src={verification.idDocumentUrl}
                alt="Submitted ID document"
                className="h-56 w-full object-cover transition-opacity hover:opacity-90"
                loading="lazy"
              />
            </a>
          </figure>
          <figure className="space-y-2">
            <figcaption className="text-xs text-muted-foreground">Selfie</figcaption>
            <a
              href={verification.selfieUrl}
              target="_blank"
              rel="noreferrer"
              className="block overflow-hidden rounded-lg border"
            >
              <img
                src={verification.selfieUrl}
                alt="Submitted selfie"
                className="h-56 w-full object-cover transition-opacity hover:opacity-90"
                loading="lazy"
              />
            </a>
          </figure>
        </div>
      </section>

      {/* Submission history */}
      {history.length > 0 && (
        <>
          <Separator />
          <section className="space-y-3">
            <h3 className="text-sm font-semibold">Other submissions ({history.length})</h3>
            <ul className="space-y-2">
              {history.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between rounded-md border px-3 py-2 text-sm"
                >
                  <Badge className={getVerificationStatusBadgeClass(item.status)}>
                    {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                  </Badge>
                  <span className="text-muted-foreground">
                    {format(parseISO(item.createdAt), 'PP')}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
