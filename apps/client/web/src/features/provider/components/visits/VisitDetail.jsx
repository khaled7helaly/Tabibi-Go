'use client';

import { useState } from 'react';
import { Clock3, MapPin, MessageSquareText, Navigation, Phone, Play, CircleCheckBig, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Alert } from '@/components/ui/Alert';
import { Button, buttonVariants } from '@/components/ui/Button';
import { tokens } from '@/components/ui/tokens';
import { cn } from '@/lib/utils/cn';
import { REQUEST_ACTIONS } from '../../api/provider-endpoints';
import { areaLabel } from '../../constants/egypt-areas';
import { PROVIDER_ROUTES } from '../../constants/routes';
import { ACTIVE_VISIT_STATUSES, REQUEST_STATUS, STATUS_TONE, UPCOMING_STATUSES } from '../../constants/statuses';
import { useRequestAction, useRequestDetails } from '../../hooks/useRequests';
import { providerErrorMessage } from '../../lib/error-message';
import { formatMoney } from '../../lib/format';
import { mapsLink } from '../../lib/visits';
import { PageHeader } from '../common/PageHeader';
import { QueryError } from '../common/QueryError';
import { SectionCard } from '../common/SectionCard';
import { ListSkeleton } from '../common/Skeletons';
import { StatusBadge } from '../common/StatusBadge';
import { WhenText } from '../common/WhenText';
import { DeclineSheet } from '../requests/DeclineSheet';
import { PatientLine } from '../requests/PatientLine';
import { VisitSteps } from './VisitSteps';

/** /provider/visits/[id] — who, where, when, and the next action (start, finish or cancel). */
export function VisitDetail({ id }) {
  const t = useTranslations('provider.visits');
  const tr = useTranslations('provider.requestStatus');
  const ts = useTranslations('provider.services');
  const tp = useTranslations('provider');
  const locale = useLocale();
  const query = useRequestDetails(id);
  const action = useRequestAction();
  const [cancelOpen, setCancelOpen] = useState(false);
  const visit = query.data;

  const header = (
    <PageHeader
      backHref={PROVIDER_ROUTES.visits}
      backLabel={t('back')}
      title={visit ? visit.service.title : t('detailTitle')}
      actions={visit ? <StatusBadge tone={STATUS_TONE.request[visit.status] ?? 'neutral'}>{tr(visit.status)}</StatusBadge> : null}
    />
  );

  if (query.isPending) {
    return (
      <div className="mx-auto w-full max-w-[760px]">
        {header}
        <ListSkeleton rows={3} />
      </div>
    );
  }
  if (query.isError) return <QueryError error={query.error} onRetry={query.refetch} />;
  if (!visit) {
    return (
      <div className="mx-auto w-full max-w-[760px]">
        {header}
        <Alert tone="error">{t('notFound')}</Alert>
      </div>
    );
  }

  const run = (status, { reason, success } = {}) =>
    action.mutate(
      { id: visit.id, status, reason },
      {
        onSuccess: () => {
          setCancelOpen(false);
          toast.success(t(success));
        },
        onError: (error) => toast.error(providerErrorMessage(error, tp)),
      },
    );
  const busy = action.isPending;
  const canStart = UPCOMING_STATUSES.has(visit.status);
  const canFinish = visit.status === REQUEST_STATUS.IN_PROGRESS;
  const { location, patient } = visit;
  const place = [location.address, areaLabel(location, locale)].filter(Boolean).join(locale === 'ar' ? '، ' : ', ');

  return (
    <div className="mx-auto w-full max-w-[760px]">
      {header}

      <div className="flex flex-col gap-5">
        <SectionCard>
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <WhenText value={visit.scheduledAt} className={cn('text-lg leading-7 font-semibold', tokens.text)} />
              <p className={cn('text-base font-semibold tabular-nums', tokens.text)}>{formatMoney(visit.price, locale, visit.currency)}</p>
            </div>
            <VisitSteps status={visit.status} />
            {visit.service.durationMinutes ? (
              <p className={cn('flex items-center gap-1.5 text-sm', tokens.textSecondary)}>
                <Clock3 aria-hidden="true" className="size-4" strokeWidth={1.75} />
                {ts('minutes', { count: visit.service.durationMinutes })}
              </p>
            ) : null}
          </div>
        </SectionCard>

        <div className="grid gap-5 md:grid-cols-2">
          <SectionCard title={t('patient')} titleId="visit-patient">
            <PatientLine request={visit} full className={cn('text-sm leading-6', tokens.text)} />
            {/* The call button only while the visit is active; afterwards the number isn't needed. */}
            {patient.phone && ACTIVE_VISIT_STATUSES.has(visit.status) ? (
              <a href={`tel:${patient.phone}`} className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'mt-3')}>
                <Phone aria-hidden="true" className="size-4" strokeWidth={1.75} />
                <span dir="ltr">{patient.phone}</span>
              </a>
            ) : (
              <p className={cn('mt-2 text-xs', tokens.textMuted)}>{t('phoneHidden')}</p>
            )}
          </SectionCard>

          <SectionCard title={t('location')} titleId="visit-location">
            {place ? (
              <>
                <p className={cn('flex items-start gap-1.5 text-sm leading-6', tokens.text)}>
                  <MapPin aria-hidden="true" className="mt-1 size-4 shrink-0" strokeWidth={1.75} />
                  {place}
                </p>
                <a
                  href={mapsLink(location)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'mt-3')}
                >
                  <Navigation aria-hidden="true" className="size-4" strokeWidth={1.75} />
                  {t('openMaps')}
                </a>
              </>
            ) : (
              <p className={cn('text-sm', tokens.textMuted)}>{t('noAddress')}</p>
            )}
          </SectionCard>
        </div>

        {visit.notes ? (
          <SectionCard title={t('notes')} titleId="visit-notes">
            <p className={cn('flex items-start gap-2 text-sm leading-6', tokens.textSecondary)}>
              <MessageSquareText aria-hidden="true" className="mt-1 size-4 shrink-0" strokeWidth={1.75} />
              {visit.notes}
            </p>
          </SectionCard>
        ) : null}

        {canStart || canFinish ? (
          <div className={cn('flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:justify-between', tokens.border)}>
            {canStart ? (
              <Button variant="ghost" size="md" disabled={busy} onClick={() => setCancelOpen(true)}>
                <X aria-hidden="true" className="size-4" strokeWidth={1.75} />
                {t('cancel')}
              </Button>
            ) : (
              <span />
            )}
            {canStart ? (
              <Button variant="ink" size="md" loading={busy} onClick={() => run(REQUEST_ACTIONS.start, { success: 'startedToast' })} className="sm:min-w-44">
                <Play aria-hidden="true" className="size-4 rtl:rotate-180" strokeWidth={1.75} />
                {t('start')}
              </Button>
            ) : (
              <Button variant="ink" size="md" loading={busy} onClick={() => run(REQUEST_ACTIONS.complete, { success: 'completedToast' })} className="sm:min-w-44">
                <CircleCheckBig aria-hidden="true" className="size-4" strokeWidth={1.75} />
                {t('complete')}
              </Button>
            )}
          </div>
        ) : null}
      </div>

      <DeclineSheet
        mode="cancel"
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        pending={busy}
        onConfirm={(reason) => run(REQUEST_ACTIONS.cancel, { reason, success: 'cancelledToast' })}
      />
    </div>
  );
}
