'use client';

import { useState } from 'react';
import { CalendarClock, CheckCircle2, ClipboardList, Clock, FileQuestion } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { tokens } from '@/components/ui/tokens';
import { cn } from '@/lib/utils/cn';
import { pickLocalized } from '../../lib/catalog';
import { formatDate } from '../../lib/format';
import { Sheet } from '../common/Sheet';

/**
 * Exam instructions & confirmation sheet shown before launching a timed attempt.
 * Forces explicit confirmation so providers review duration, questions, passing score, and window.
 */
export function OnlineExamInstructionsSheet({ open, onOpenChange, card, loading, onConfirmStart }) {
  const t = useTranslations('provider.exam');
  const ta = useTranslations('provider.applications');
  const tc = useTranslations('provider.actions');
  const locale = useLocale();
  const [confirmed, setConfirmed] = useState(false);

  const exam = card?.exam ?? {};
  const title = pickLocalized(exam.titleAr, exam.titleEn, locale) || exam.title || t('title');
  const description = pickLocalized(exam.descriptionAr, exam.descriptionEn, locale);
  const instructions = pickLocalized(exam.instructionsAr, exam.instructionsEn, locale) || exam.instructions;

  const formatDt = (iso) =>
    iso ? formatDate(iso, locale, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : null;

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) setConfirmed(false);
        onOpenChange(next);
      }}
      title={t('instructionsTitle')}
      description={title}
      closeLabel={tc('close')}
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={loading}>
            {tc('cancel')}
          </Button>
          <Button
            onClick={() => onConfirmStart?.()}
            loading={loading}
            disabled={!confirmed}
          >
            {t('confirmAndStart')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {description ? <p className={cn('text-sm leading-6', tokens.textSecondary)}>{description}</p> : null}

        <dl className={cn('grid gap-3 rounded-xl border p-4 sm:grid-cols-2', tokens.surfaceAlt, tokens.border)}>
          <div className="flex items-center gap-2 text-sm">
            <Clock aria-hidden="true" className={cn('size-4 shrink-0', tokens.textBrand)} strokeWidth={1.75} />
            <span className={tokens.text}>{t('duration', { count: exam.durationMinutes ?? 0 })}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <FileQuestion aria-hidden="true" className={cn('size-4 shrink-0', tokens.textBrand)} strokeWidth={1.75} />
            <span className={tokens.text}>{ta('examQuestions', { count: exam.questionsCount ?? 0 })}</span>
          </div>
          {exam.passingScore != null ? (
            <div className="flex items-center gap-2 text-sm">
              <CheckCircle2 aria-hidden="true" className={cn('size-4 shrink-0', tokens.textBrand)} strokeWidth={1.75} />
              <span className={tokens.text}>{t('passingScore', { score: exam.passingScore })}</span>
            </div>
          ) : null}
          <div className="flex items-center gap-2 text-sm">
            <ClipboardList aria-hidden="true" className={cn('size-4 shrink-0', tokens.textBrand)} strokeWidth={1.75} />
            <span className={tokens.text}>
              {t('allowedAttempts', { used: card?.attemptsUsed ?? 0, max: card?.maxAttempts ?? exam.maxAttempts ?? 1 })}
            </span>
          </div>
        </dl>

        <div className={cn('rounded-xl border p-3.5 text-sm', tokens.surface, tokens.border)}>
          <p className={cn('flex items-center gap-1.5 text-xs font-medium', tokens.textMuted)}>
            <CalendarClock aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
            <span>{t('windowLabel')}</span>
            {exam.timezone ? <span>({exam.timezone})</span> : null}
          </p>
          <p className={cn('mt-1', tokens.text)}>
            {card?.availableFrom || card?.availableUntil
              ? `${formatDt(card?.availableFrom) || '—'} → ${formatDt(card?.availableUntil) || '—'}`
              : t('noWindowLimit')}
          </p>
          {exam.assignmentNote ? <p className={cn('mt-2 text-xs', tokens.textSecondary)}>{exam.assignmentNote}</p> : null}
        </div>

        {instructions ? (
          <Alert tone="info">
            <p className="font-medium">{t('instructions')}</p>
            <p className="mt-1 whitespace-pre-line">{instructions}</p>
          </Alert>
        ) : null}

        <label className={cn('flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-sm', tokens.surface, tokens.border)}>
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(e) => setConfirmed(e.target.checked)}
            className={cn('mt-0.5 size-4 shrink-0', tokens.controlAccent)}
          />
          <span className={tokens.text}>{t('instructionsConfirmLabel')}</span>
        </label>
      </div>
    </Sheet>
  );
}
