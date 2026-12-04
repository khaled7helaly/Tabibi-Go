'use client';

import { useState } from 'react';
import { CalendarClock, ClipboardList, MapPin, UserRound } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Alert } from '@/components/ui/Alert';
import { Button, buttonVariants } from '@/components/ui/Button';
import { tokens } from '@/components/ui/tokens';
import { EmptyState } from '@/features/provider/components/common/EmptyState';
import { StatusBadge } from '@/features/provider/components/common/StatusBadge';
import { governorateLabel } from '@/features/provider/constants/egypt-areas';
import { pickLocalized } from '@/features/provider/lib/catalog';
import { formatDate } from '@/features/provider/lib/format';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils/cn';
import { useCancelPatientRequest, useMyPatientRequests } from '../hooks/usePatientRequests';

const STATUS_TONE = {
  open: 'brand',
  assigned: 'success',
  completed: 'success',
  cancelled: 'neutral',
  expired: 'warning',
  rejected: 'error',
};

export function PatientRequestsView() {
  const t = useTranslations('patient.requests');
  const te = useTranslations('patient.errors');
  const locale = useLocale();
  const [statusFilter, setStatusFilter] = useState('all');

  const query = useMyPatientRequests({ status: statusFilter });
  const cancelMutation = useCancelPatientRequest();
  const items = query.data?.requests ?? [];

  const handleCancel = async (id) => {
    try {
      await cancelMutation.mutateAsync({ id });
      toast.success(t('cancelledToast'));
    } catch (error) {
      toast.error(error?.message || te('fallback'));
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[920px] flex-col gap-6 px-4 py-8 sm:px-6 lg:py-12">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className={cn('text-[28px] leading-9 font-semibold', tokens.text)}>{t('title')}</h1>
          <p className={cn('mt-1 text-sm leading-6', tokens.textSecondary)}>{t('subtitle')}</p>
        </div>
        <Link href="/services" className={buttonVariants({ variant: 'ink', size: 'md' })}>
          {t('browseCta')}
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {['all', 'open', 'closed'].map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setStatusFilter(tab)}
            className={cn(
              'rounded-full border px-4 py-1.5 text-xs font-medium transition-colors',
              statusFilter === tab
                ? cn(tokens.inkButton, 'border-transparent')
                : cn(tokens.surfaceAlt, tokens.textSecondary, tokens.border, tokens.hoverFill),
            )}
          >
            {t(tab)}
          </button>
        ))}
      </div>

      {query.isPending ? (
        <div className="flex flex-col gap-3">
          {[1, 2].map((idx) => (
            <div key={idx} className={cn('h-32 animate-pulse rounded-2xl border', tokens.surfaceAlt, tokens.border)} />
          ))}
        </div>
      ) : query.isError ? (
        <Alert tone="error">{te('fallback')}</Alert>
      ) : items.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={t('emptyTitle')}
          description={t('emptyBody')}
          action={
            <Link href="/services" className={buttonVariants({ variant: 'ink', size: 'md' })}>
              {t('browseCta')}
            </Link>
          }
        />
      ) : (
        <ul className="flex flex-col gap-4">
          {items.map((req) => {
            const serviceTitle = req.service ? pickLocalized(req.service.nameAr, req.service.nameEn, locale) : '—';
            const whenLabel = req.preferredAt
              ? formatDate(req.preferredAt, locale, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
              : '—';

            return (
              <li
                key={req.id}
                className={cn('flex flex-col gap-4 rounded-2xl border p-5', tokens.surface, tokens.border)}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge tone={req.type === 'direct' ? 'info' : 'neutral'} dot={false}>
                        {req.type === 'direct' ? t('directBadge') : t('publicBadge')}
                      </StatusBadge>
                      <StatusBadge tone={STATUS_TONE[req.status] ?? 'neutral'}>
                        {t(`status.${req.status}`, { defaultValue: req.status })}
                      </StatusBadge>
                    </div>
                    <h2 className={cn('mt-2 text-lg font-semibold', tokens.text)}>{serviceTitle}</h2>
                  </div>

                  {req.status === 'open' ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={cancelMutation.isPending}
                      onClick={() => handleCancel(req.id)}
                    >
                      {t('cancelAction')}
                    </Button>
                  ) : null}
                </div>

                <dl className={cn('flex flex-wrap gap-x-6 gap-y-2 text-sm', tokens.textSecondary)}>
                  <div className="flex items-center gap-1.5">
                    <CalendarClock aria-hidden="true" className="size-4" />
                    <dt className="sr-only">{t('preferredAt')}</dt>
                    <dd>{whenLabel}</dd>
                  </div>
                  {req.governorate ? (
                    <div className="flex items-center gap-1.5">
                      <MapPin aria-hidden="true" className="size-4" />
                      <dd>{governorateLabel(req.governorate, locale)}</dd>
                    </div>
                  ) : null}
                  {req.targetProvider ? (
                    <div className="flex items-center gap-1.5">
                      <UserRound aria-hidden="true" className="size-4" />
                      <dd>
                        {t('targetProvider')}: <strong className={tokens.text}>{req.targetProvider.fullName}</strong>
                      </dd>
                    </div>
                  ) : null}
                  <div>
                    <span>{t('budget')}: </span>
                    <strong className={cn('tabular-nums', tokens.text)}>{req.budget} EGP</strong>
                  </div>
                  {req.type !== 'direct' ? (
                    <div>{t('offersCount', { count: req.offersCount ?? 0 })}</div>
                  ) : null}
                </dl>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
