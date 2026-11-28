/**
 * src/components/providers/provider-badges.tsx
 * ------------------------------------------------------------------
 * Badges for the provider review: application statuses, the four verification
 * stages (verificationService.js: identity / license / experience / skills),
 * required-document states, assessment statuses and results.
 */

import { useTranslation } from 'react-i18next'

import { Badge } from '@/components/ui/badge'
import type {
  ApplicationStatus,
  AssessmentResult,
  AssessmentStatus,
  DocumentStatus,
  VerificationStageState,
} from '@/features/providers/providersApi'
import { cn } from '@/lib/utils'

const GREEN = 'bg-green-600/10 text-green-800 dark:text-green-400'
const AMBER = 'border-amber-500/50 text-amber-800 dark:text-amber-400'

export function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  const { t } = useTranslation()
  const cls =
    status === 'approved'
      ? GREEN
      : status === 'rejected'
        ? ''
        : status === 'interview_required'
          ? 'bg-blue-600/10 text-blue-800 dark:text-blue-400'
          : AMBER
  const variant = status === 'rejected' ? 'destructive' : status === 'approved' || status === 'interview_required' ? 'secondary' : 'outline'
  return (
    <Badge variant={variant} className={cn(cls)}>
      {t(`applications.status.${status}`)}
    </Badge>
  )
}

export function StageBadge({ state, label }: { state: VerificationStageState; label: string }) {
  const { t } = useTranslation()
  const variant = state === 'verified' ? 'secondary' : state === 'rejected' ? 'destructive' : 'outline'
  return (
    <Badge variant={variant} className={cn(state === 'verified' ? GREEN : state === 'pending' ? AMBER : '')}>
      {label}: {t(`stageState.${state}`)}
    </Badge>
  )
}

export function DocumentStatusBadge({ status }: { status: DocumentStatus | 'missing' }) {
  const { t } = useTranslation()
  const variant = status === 'approved' ? 'secondary' : status === 'rejected' ? 'destructive' : 'outline'
  return (
    <Badge variant={variant} className={cn(status === 'approved' ? GREEN : status === 'pending' || status === 'missing' ? AMBER : '')}>
      {t(`docState.${status}`)}
    </Badge>
  )
}

export function AssessmentStatusBadge({ status }: { status: AssessmentStatus }) {
  const { t } = useTranslation()
  const variant = status === 'completed' ? 'secondary' : status === 'cancelled' || status === 'rescheduled' ? 'outline' : 'outline'
  return (
    <Badge variant={variant} className={cn(status === 'completed' ? GREEN : status === 'scheduled' ? AMBER : 'text-muted-foreground')}>
      {t(`assessment.status.${status}`)}
    </Badge>
  )
}

export function AssessmentResultBadge({ result }: { result: AssessmentResult }) {
  const { t } = useTranslation()
  if (result === 'pending') {
    return (
      <Badge variant="outline" className="text-muted-foreground">
        {t('assessment.result.pending')}
      </Badge>
    )
  }
  return (
    <Badge variant={result === 'passed' ? 'secondary' : 'destructive'} className={cn(result === 'passed' ? GREEN : '')}>
      {t(`assessment.result.${result}`)}
    </Badge>
  )
}
