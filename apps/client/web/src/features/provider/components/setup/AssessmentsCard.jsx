'use client';

import { CalendarClock, ExternalLink, MapPin, MonitorPlay } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { buttonVariants } from '@/components/ui/Button';
import { tokens } from '@/components/ui/tokens';
import { cn } from '@/lib/utils/cn';
import { useAssessments } from '../../hooks/useAssessments';
import { StatusBadge } from '../common/StatusBadge';
import { WhenText } from '../common/WhenText';

const STATUS_TONE = { scheduled: 'brand', rescheduled: 'warning', completed: 'success', cancelled: 'neutral' };
const RESULT_TONE = { pending: 'neutral', passed: 'success', failed: 'error' };

const mapsSearch = (place) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`;

/**
 * The interview / practical exam the Admin scheduled: when, online or in person, the link or the place,
 * and the result. Shown while the application is `interview_required`.
 */
export function AssessmentsCard({ enabled, className }) {
  const t = useTranslations('provider.assessments');
  const query = useAssessments(enabled);
  if (!enabled) return null;

  const items = query.data?.items ?? [];
  // Rescheduled entries are replaced by a new one: show what is still relevant.
  const visible = items.filter((item) => item.status !== 'rescheduled');

  return (
    <section
      aria-labelledby="assessments-title"
      className={cn('rounded-2xl border p-4 sm:p-5', tokens.surface, tokens.attentionBorder, className)}
    >
      <div className="flex items-center gap-2.5">
        <span aria-hidden="true" className={cn('flex size-9 items-center justify-center rounded-[10px]', tokens.fillBrandSoft, tokens.textBrand)}>
          <CalendarClock className="size-[18px]" strokeWidth={1.75} />
        </span>
        <h2 id="assessments-title" className={cn('text-base leading-6 font-semibold', tokens.text)}>
          {t('title')}
        </h2>
      </div>

      {query.isPending ? (
        <div className={cn('mt-4 h-20 animate-pulse rounded-xl', tokens.surfaceAlt)} />
      ) : !visible.length ? (
        <p className={cn('mt-3 text-sm leading-5', tokens.textSecondary)}>{t('noSchedule')}</p>
      ) : (
        <ul className={cn('mt-4 flex flex-col divide-y', tokens.divideLine)}>
          {visible.map((item) => {
            const online = item.mode === 'online';
            const open = item.status === 'scheduled';
            return (
              <li key={item.id} className="flex flex-col gap-2.5 py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center gap-2">
                  {item.kind === 'exam' ? (
                    <span className={cn('text-sm font-semibold', tokens.text)}>{t('examTitle')}</span>
                  ) : null}
                  <StatusBadge tone={STATUS_TONE[item.status] ?? 'neutral'}>{t(`status.${item.status}`)}</StatusBadge>
                  {item.status === 'completed' ? (
                    <StatusBadge tone={RESULT_TONE[item.result] ?? 'neutral'}>{t(`result.${item.result}`)}</StatusBadge>
                  ) : null}
                </div>

                <WhenText value={item.scheduledAt} className={cn('text-lg leading-7 font-semibold', tokens.text)} />

                <p className={cn('flex items-center gap-1.5 text-sm', tokens.textSecondary)}>
                  {online ? (
                    <MonitorPlay aria-hidden="true" className="size-4" strokeWidth={1.75} />
                  ) : (
                    <MapPin aria-hidden="true" className="size-4" strokeWidth={1.75} />
                  )}
                  {online ? t('online') : item.location || t('offline')}
                </p>

                {item.description ? (
                  <p className={cn('text-sm leading-6 whitespace-pre-line', tokens.textSecondary)}>{item.description}</p>
                ) : null}

                {open && online && item.meetingUrl ? (
                  <a
                    href={item.meetingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(buttonVariants({ variant: 'ink', size: 'md' }), 'self-start')}
                  >
                    <ExternalLink aria-hidden="true" className="size-4" strokeWidth={1.75} />
                    {t('join')}
                  </a>
                ) : null}
                {open && !online && item.location ? (
                  <a
                    href={mapsSearch(item.location)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(buttonVariants({ variant: 'secondary', size: 'md' }), 'self-start')}
                  >
                    <MapPin aria-hidden="true" className="size-4" strokeWidth={1.75} />
                    {t('openMap')}
                  </a>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
