'use client';

import { Clock3, MapPin, PencilLine } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Alert } from '@/components/ui/Alert';
import { buttonVariants } from '@/components/ui/Button';
import { tokens } from '@/components/ui/tokens';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils/cn';
import { areaLabel } from '../../constants/egypt-areas';
import { serviceRoute } from '../../constants/routes';
import { formatMoney } from '../../lib/format';
import { serviceState } from '../../lib/service-state';
import { PublicationActions } from './PublicationActions';
import { ServiceStatus } from './ServiceStatus';

export function ServiceCard({ service }) {
  const t = useTranslations('provider.services');
  const locale = useLocale();
  const state = serviceState(service);
  const areas = service.serviceAreas.map((area) => areaLabel(area, locale));

  return (
    <li className={cn('flex flex-col gap-3 rounded-2xl border p-4 sm:p-5', tokens.surface, tokens.border)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className={cn('text-base leading-6 font-semibold', tokens.text)}>{service.title}</h3>
          <p className={cn('mt-1 line-clamp-2 text-sm leading-5', tokens.textSecondary)}>{service.description}</p>
        </div>
        <p className={cn('shrink-0 text-base leading-6 font-semibold tabular-nums', tokens.text)}>
          {formatMoney(service.price, locale, service.currency)}
        </p>
      </div>

      <div className={cn('flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm', tokens.textSecondary)}>
        <ServiceStatus service={service} />
        <span className="inline-flex items-center gap-1.5">
          <Clock3 aria-hidden="true" className="size-4" strokeWidth={1.75} />
          {t('minutes', { count: service.durationMinutes })}
        </span>
        {areas.length ? (
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <MapPin aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} />
            <span className="truncate">
              {areas.slice(0, 2).join(locale === 'ar' ? '، ' : ', ')}
              {areas.length > 2 ? ` +${areas.length - 2}` : ''}
            </span>
          </span>
        ) : null}
      </div>

      {state.reason ? <Alert tone={state.tone === 'error' ? 'error' : 'warning'}>{t('reason', { reason: state.reason })}</Alert> : null}

      <div className="flex flex-wrap gap-2">
        <Link href={serviceRoute(service.id)} className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
          <PencilLine aria-hidden="true" className="size-4" strokeWidth={1.75} />
          <span>
            {t('edit')}
            <span className="sr-only"> — {service.title}</span>
          </span>
        </Link>
        <PublicationActions service={service} />
      </div>
    </li>
  );
}
