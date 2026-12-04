'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flag,
  LayoutGrid,
  List,
  Loader2,
  Save,
  XCircle,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { tokens } from '@/components/ui/tokens';
import { cn } from '@/lib/utils/cn';
import { useExamAttempt, useSaveExamAnswers, useSubmitExam } from '../../hooks/useOnlineExams';
import { pickLocalized } from '../../lib/catalog';
import { providerErrorMessage } from '../../lib/error-message';
import { QueryError } from '../common/QueryError';
import { Sheet } from '../common/Sheet';
import { PageSkeleton } from '../common/Skeletons';

const AUTO_SAVE_MS = 1200;

function formatDuration(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = String(Math.floor(total / 60)).padStart(2, '0');
  const seconds = String(total % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
}

const isQuestionAnswered = (answer, question) => {
  if (!answer) return false;
  if (question.type === 'mcq') return Boolean(answer.optionId);
  if (question.type === 'multi_select') return Array.isArray(answer.selectedOptionIds) && answer.selectedOptionIds.length > 0;
  if (question.type === 'true_false') return typeof answer.boolValue === 'boolean';
  return Boolean(answer.text && answer.text.trim().length > 0);
};

const toAnswerList = (answers) =>
  Object.entries(answers).map(([questionId, value]) => ({ questionId, ...value }));

/** Outer loader for a running or finished exam attempt. */
export function OnlineExamRunner({ attemptId, onExit }) {
  const t = useTranslations('provider.exam');
  const query = useExamAttempt(attemptId);
  const [submittedResult, setSubmittedResult] = useState(null);

  if (query.isPending) return <PageSkeleton />;
  if (query.isError) return <QueryError error={query.error} onRetry={query.refetch} />;

  const payload = query.data;
  if (!payload) {
    return (
      <Alert tone="info" action={<Button variant="secondary" size="sm" onClick={onExit}>{t('backToApplication')}</Button>}>
        {t('notRunning')}
      </Alert>
    );
  }

  if (submittedResult) {
    return <ResultView result={submittedResult} onExit={onExit} />;
  }

  if (payload.running === false) {
    if (payload.status === 'submitted' || payload.status === 'graded' || payload.status === 'expired') {
      return <ResultView result={payload} onExit={onExit} />;
    }
    return (
      <Alert tone="info" action={<Button variant="secondary" size="sm" onClick={onExit}>{t('backToApplication')}</Button>}>
        {t('notRunning')}
      </Alert>
    );
  }

  return (
    <OnlineExamSession
      key={payload.attemptId}
      attemptId={attemptId}
      payload={payload}
      onSubmitted={setSubmittedResult}
    />
  );
}

/** Distraction-free running exam session with navigator, Previous/Next, autosave, and server-synced timer. */
function OnlineExamSession({ attemptId, payload, onSubmitted }) {
  const t = useTranslations('provider.exam');
  const te = useTranslations('provider');
  const locale = useLocale();
  const save = useSaveExamAnswers(attemptId);
  const submit = useSubmitExam();

  const [answers, setAnswers] = useState(() => {
    const initial = {};
    (payload.answers ?? []).forEach((answer) => {
      initial[answer.questionId] = {
        optionId: answer.optionId ?? null,
        selectedOptionIds: Array.isArray(answer.selectedOptionIds) ? answer.selectedOptionIds : [],
        boolValue: answer.boolValue ?? null,
        text: answer.text ?? '',
      };
    });
    return initial;
  });

  const [flagged, setFlagged] = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [viewMode, setViewMode] = useState('single'); // 'single' | 'all'
  const [dirty, setDirty] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [serverOffsetMs] = useState(() => (payload.serverNow ? new Date(payload.serverNow).getTime() - Date.now() : 0));
  const autoSubmittedRef = useRef(false);

  // One-second tick for the countdown.
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const questions = useMemo(() => payload.questions ?? [], [payload.questions]);
  const total = questions.length;
  const safeIndex = Math.min(Math.max(currentIndex, 0), Math.max(total - 1, 0));
  const activeQuestion = questions[safeIndex] ?? null;

  const deadline = payload.expiresAt ? new Date(payload.expiresAt).getTime() : null;
  const remaining = deadline ? deadline - (now + serverOffsetMs) : null;

  const answeredCount = useMemo(
    () => questions.filter((q) => isQuestionAnswered(answers[q.id], q)).length,
    [answers, questions],
  );
  const unansweredCount = Math.max(total - answeredCount, 0);
  const flaggedCount = useMemo(
    () => questions.filter((q) => Boolean(flagged[q.id])).length,
    [flagged, questions],
  );

  // Autosave changed answers.
  useEffect(() => {
    if (!dirty) return undefined;
    const handle = setTimeout(async () => {
      try {
        await save.mutateAsync(toAnswerList(answers));
        setDirty(false);
        setSaveError(false);
      } catch {
        setSaveError(true);
      }
    }, AUTO_SAVE_MS);
    return () => clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dirty, answers]);

  const handleManualSave = async () => {
    try {
      await save.mutateAsync(toAnswerList(answers));
      setDirty(false);
      setSaveError(false);
      toast.success(t('saved'));
    } catch {
      setSaveError(true);
      toast.error(t('saveError'));
    }
  };

  const doSubmit = async () => {
    try {
      const finished = await submit.mutateAsync({ attemptId, answers: toAnswerList(answers) });
      setConfirmOpen(false);
      onSubmitted(finished);
    } catch (error) {
      toast.error(providerErrorMessage(error, te));
    }
  };

  // Time is up: auto-submit once.
  useEffect(() => {
    if (remaining == null || remaining > 0 || autoSubmittedRef.current) return;
    autoSubmittedRef.current = true;
    doSubmit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining]);

  const setAnswer = (questionId, patch) => {
    setAnswers((prev) => ({ ...prev, [questionId]: { ...prev[questionId], ...patch } }));
    setDirty(true);
  };

  const toggleFlag = (questionId) => {
    setFlagged((prev) => ({ ...prev, [questionId]: !prev[questionId] }));
  };

  const examTitle = pickLocalized(payload.exam?.titleAr, payload.exam?.titleEn, locale) || payload.exam?.title || t('title');
  const instructions = pickLocalized(payload.exam?.instructionsAr, payload.exam?.instructionsEn, locale) || payload.exam?.instructions;

  return (
    <div className="mx-auto flex w-full max-w-[920px] flex-col gap-5 pb-28">
      {/* Header & Countdown Timer */}
      <header className={cn('flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4', tokens.surface, tokens.border)}>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className={cn('truncate text-lg font-semibold', tokens.text)}>{examTitle}</h1>
            {payload.exam?.code ? (
              <span className={cn('rounded border px-2 py-0.5 font-mono text-xs', tokens.border, tokens.textMuted)}>
                {payload.exam.code}
              </span>
            ) : null}
          </div>
          <p className={cn('mt-0.5 text-sm', tokens.textSecondary)}>{t('answered', { answered: answeredCount, total })}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setViewMode((m) => (m === 'single' ? 'all' : 'single'))}
          >
            {viewMode === 'single' ? (
              <>
                <List aria-hidden="true" className="me-1.5 size-4" strokeWidth={1.75} />
                {t('viewAll')}
              </>
            ) : (
              <>
                <LayoutGrid aria-hidden="true" className="me-1.5 size-4" strokeWidth={1.75} />
                {t('viewSingle')}
              </>
            )}
          </Button>

          <div
            className={cn(
              'inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-semibold tabular-nums',
              remaining != null && remaining < 60_000 ? tokens.fillErrorSoft : tokens.fillBrandSoft,
              remaining != null && remaining < 60_000 ? tokens.textError : tokens.textBrand,
            )}
            role="timer"
            aria-live="off"
          >
            <Clock aria-hidden="true" className="size-4" strokeWidth={1.75} />
            {remaining != null ? formatDuration(remaining) : '—'}
          </div>
        </div>
      </header>

      {instructions ? <Alert tone="info">{instructions}</Alert> : null}
      {saveError ? <Alert tone="warning">{t('saveError')}</Alert> : null}

      {/* Question Navigator Palette */}
      {total > 1 ? (
        <nav aria-label={t('questionNavigator')} className={cn('rounded-2xl border p-3.5', tokens.surface, tokens.border)}>
          <div className="flex flex-wrap items-center gap-2">
            <span className={cn('me-1 text-xs font-medium', tokens.textMuted)}>{t('questionNavigator')}:</span>
            {questions.map((q, idx) => {
              const done = isQuestionAnswered(answers[q.id], q);
              const isFlag = Boolean(flagged[q.id]);
              const isCurrent = viewMode === 'single' && idx === safeIndex;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    setViewMode('single');
                    setCurrentIndex(idx);
                  }}
                  className={cn(
                    'relative inline-flex size-8 items-center justify-center rounded-lg border text-xs font-semibold transition-colors',
                    isCurrent
                      ? cn(tokens.fillBrand, tokens.textOnBrand, 'border-transparent')
                      : done
                        ? cn(tokens.fillBrandSoft, tokens.textBrand, tokens.border)
                        : cn(tokens.surface, tokens.textSecondary, tokens.border),
                  )}
                >
                  {idx + 1}
                  {isFlag ? (
                    <Flag
                      aria-hidden="true"
                      className={cn('absolute -end-1 -top-1 size-3 fill-current', tokens.textWarning)}
                      strokeWidth={2}
                    />
                  ) : null}
                </button>
              );
            })}
          </div>
        </nav>
      ) : null}

      {/* Questions Area */}
      {viewMode === 'single' && activeQuestion ? (
        <QuestionCard
          question={activeQuestion}
          index={safeIndex}
          locale={locale}
          value={answers[activeQuestion.id] ?? {}}
          flagged={Boolean(flagged[activeQuestion.id])}
          onToggleFlag={() => toggleFlag(activeQuestion.id)}
          onChange={(patch) => setAnswer(activeQuestion.id, patch)}
        />
      ) : (
        <ol className="flex flex-col gap-4">
          {questions.map((question, index) => (
            <li key={question.id}>
              <QuestionCard
                question={question}
                index={index}
                locale={locale}
                value={answers[question.id] ?? {}}
                flagged={Boolean(flagged[question.id])}
                onToggleFlag={() => toggleFlag(question.id)}
                onChange={(patch) => setAnswer(question.id, patch)}
              />
            </li>
          ))}
        </ol>
      )}

      {/* Single-Question Prev / Next Controls */}
      {viewMode === 'single' && total > 1 ? (
        <div className="flex items-center justify-between gap-3">
          <Button
            type="button"
            variant="secondary"
            disabled={safeIndex === 0}
            onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
          >
            <ArrowLeft aria-hidden="true" className="me-1.5 size-4 rtl:rotate-180" strokeWidth={1.75} />
            {t('previousQuestion')}
          </Button>
          <span className={cn('text-xs font-medium tabular-nums', tokens.textMuted)}>
            {safeIndex + 1} / {total}
          </span>
          <Button
            type="button"
            variant="secondary"
            disabled={safeIndex >= total - 1}
            onClick={() => setCurrentIndex((i) => Math.min(total - 1, i + 1))}
          >
            {t('nextQuestion')}
            <ArrowRight aria-hidden="true" className="ms-1.5 size-4 rtl:rotate-180" strokeWidth={1.75} />
          </Button>
        </div>
      ) : null}

      {/* Fixed Bottom Bar: Save Status, Save Progress, Submit */}
      <div className={cn('fixed inset-x-0 bottom-0 z-40 border-t p-4', tokens.overlaySurface, tokens.border)}>
        <div className="mx-auto flex w-full max-w-[920px] flex-wrap items-center justify-between gap-3">
          <span className={cn('inline-flex items-center gap-2 text-sm', tokens.textSecondary)}>
            {save.isPending ? (
              <>
                <Loader2 aria-hidden="true" className="size-4 animate-spin" strokeWidth={1.75} />
                {t('saving')}
              </>
            ) : dirty ? (
              t('unsaved')
            ) : (
              t('saved')
            )}
          </span>
          <div className="flex items-center gap-2">
            <Button type="button" variant="secondary" onClick={handleManualSave} loading={save.isPending}>
              <Save aria-hidden="true" className="me-1.5 size-4" strokeWidth={1.75} />
              {t('saveProgress')}
            </Button>
            <Button type="button" onClick={() => setConfirmOpen(true)} disabled={submit.isPending}>
              {t('submit')}
            </Button>
          </div>
        </div>
      </div>

      <Sheet
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={t('submitTitle')}
        description={t('submitBody', { answered: answeredCount, total })}
        closeLabel={te('actions.close')}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmOpen(false)} disabled={submit.isPending}>
              {te('actions.cancel')}
            </Button>
            <Button onClick={doSubmit} loading={submit.isPending}>
              {t('confirmSubmit')}
            </Button>
          </>
        }
      >
        {(unansweredCount > 0 || flaggedCount > 0) ? (
          <div className="flex flex-col gap-2">
            {unansweredCount > 0 ? (
              <Alert tone="warning" icon={AlertTriangle}>
                {t('unansweredWarning', { count: unansweredCount })}
              </Alert>
            ) : null}
            {flaggedCount > 0 ? (
              <Alert tone="info" icon={Flag}>
                {t('flaggedWarning', { count: flaggedCount })}
              </Alert>
            ) : null}
          </div>
        ) : null}
      </Sheet>
    </div>
  );
}

function QuestionCard({ question, index, locale, value, flagged, onToggleFlag, onChange }) {
  const t = useTranslations('provider.exam');
  const qText = pickLocalized(question.textAr, question.textEn, locale) || question.text;

  return (
    <div className={cn('rounded-2xl border p-4 sm:p-5', tokens.surface, tokens.border)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className={cn('mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold', tokens.fillBrandSoft, tokens.textBrand)}>
            {index + 1}
          </span>
          <div>
            <p className={cn('text-sm leading-6 font-medium', tokens.text)}>{qText}</p>
            <div className={cn('mt-1 flex flex-wrap items-center gap-2 text-xs', tokens.textMuted)}>
              {question.points != null ? <span>{t('pointsBadge', { points: question.points })}</span> : null}
              {question.isRequired !== false ? <span>· {t('requiredBadge')}</span> : null}
              {question.type === 'multi_select' ? <span>· {t('multiSelectHint')}</span> : null}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleFlag}
          className={cn(
            'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
            flagged ? cn(tokens.fillWarningSoft, tokens.textWarning, tokens.border) : cn(tokens.surface, tokens.textSecondary, tokens.border),
          )}
        >
          <Flag aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
          {flagged ? t('flaggedQuestion') : t('flagQuestion')}
        </button>
      </div>

      <div className="mt-4 ps-9">
        <AnswerField question={question} locale={locale} value={value} onChange={onChange} />
      </div>
    </div>
  );
}

function AnswerField({ question, locale, value, onChange }) {
  const t = useTranslations('provider.exam');
  const qText = pickLocalized(question.textAr, question.textEn, locale) || question.text;

  if (question.type === 'mcq') {
    return (
      <fieldset className="flex flex-col gap-2">
        <legend className="sr-only">{qText}</legend>
        {(question.options ?? []).map((option) => {
          const checked = value.optionId === option.id;
          const optText = pickLocalized(option.textAr, option.textEn, locale) || option.text;
          return (
            <label
              key={option.id}
              className={cn(
                'flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-sm transition-colors',
                checked ? tokens.choiceChecked : tokens.border,
                tokens.text,
                tokens.choiceFocus,
              )}
            >
              <input
                type="radio"
                name={question.id}
                className={cn('size-4', tokens.controlAccent)}
                checked={checked}
                onChange={() => onChange({ optionId: option.id })}
              />
              {optText}
            </label>
          );
        })}
      </fieldset>
    );
  }

  if (question.type === 'multi_select') {
    const selected = Array.isArray(value.selectedOptionIds) ? value.selectedOptionIds : [];
    const toggle = (optId) => {
      const exists = selected.includes(optId);
      const next = exists ? selected.filter((id) => id !== optId) : [...selected, optId];
      onChange({ selectedOptionIds: next });
    };
    return (
      <fieldset className="flex flex-col gap-2">
        <legend className="sr-only">{qText}</legend>
        {(question.options ?? []).map((option) => {
          const checked = selected.includes(option.id);
          const optText = pickLocalized(option.textAr, option.textEn, locale) || option.text;
          return (
            <label
              key={option.id}
              className={cn(
                'flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-sm transition-colors',
                checked ? tokens.choiceChecked : tokens.border,
                tokens.text,
                tokens.choiceFocus,
              )}
            >
              <input
                type="checkbox"
                className={cn('size-4', tokens.controlAccent)}
                checked={checked}
                onChange={() => toggle(option.id)}
              />
              {optText}
            </label>
          );
        })}
      </fieldset>
    );
  }

  if (question.type === 'true_false') {
    return (
      <fieldset className="flex flex-wrap gap-2">
        <legend className="sr-only">{qText}</legend>
        {[true, false].map((val) => {
          const checked = value.boolValue === val;
          return (
            <label
              key={String(val)}
              className={cn(
                'inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors',
                checked ? tokens.chipActive : tokens.chip,
                tokens.focusRing,
              )}
            >
              <input
                type="radio"
                name={question.id}
                className="sr-only"
                checked={checked}
                onChange={() => onChange({ boolValue: val })}
              />
              {val ? t('true') : t('false')}
            </label>
          );
        })}
      </fieldset>
    );
  }

  const isEssay = question.type === 'essay';
  const maxLength = isEssay ? 5000 : 2000;
  return (
    <div className="space-y-1">
      <textarea
        rows={isEssay ? 7 : 4}
        value={value.text ?? ''}
        onChange={(event) => onChange({ text: event.target.value })}
        maxLength={maxLength}
        placeholder={isEssay ? t('essayPlaceholder') : t('shortAnswerPlaceholder')}
        className={cn('w-full rounded-lg border bg-surface p-3 text-sm', tokens.borderInput, tokens.text, tokens.placeholder, tokens.fieldFocus)}
      />
      <p className={cn('text-end text-xs tabular-nums', tokens.textMuted)}>
        {(value.text ?? '').length} / {maxLength}
      </p>
    </div>
  );
}

function ResultView({ result, onExit }) {
  const t = useTranslations('provider.exam');
  const locale = useLocale();
  const released = result.resultsReleased !== false && !result.awaitingManualGrading;
  const passed = released && result.passed === true;
  const failed = released && result.passed === false;

  const tone = passed ? 'success' : failed ? 'error' : 'info';
  const Icon = passed ? CheckCircle2 : failed ? XCircle : Clock;
  const title = passed ? t('passed') : failed ? t('failed') : t('awaiting');

  return (
    <div className={cn('mx-auto flex w-full max-w-[600px] flex-col items-center gap-4 rounded-2xl border p-8 text-center', tokens.surface, tokens.border)}>
      <span
        aria-hidden="true"
        className={cn(
          'flex size-14 items-center justify-center rounded-full',
          tone === 'success' ? tokens.fillSuccessSoft : tone === 'error' ? tokens.fillErrorSoft : tokens.fillInfoSoft,
        )}
      >
        <Icon
          className={cn('size-7', tone === 'success' ? tokens.textSuccess : tone === 'error' ? tokens.textError : tokens.textInfo)}
          strokeWidth={1.75}
        />
      </span>
      <h1 className={cn('text-lg font-semibold', tokens.text)}>{title}</h1>

      {released && result.scorePercent != null ? (
        <div className="space-y-1">
          <p className={cn('text-base font-semibold tabular-nums', tokens.text)}>{t('score', { score: result.scorePercent })}</p>
          {result.passingScore != null ? (
            <p className={cn('text-xs', tokens.textSecondary)}>{t('passingScore', { score: result.passingScore })}</p>
          ) : null}
        </div>
      ) : null}

      {released && result.feedback?.length ? (
        <div className={cn('w-full rounded-xl border p-4 text-start', tokens.surfaceAlt, tokens.border)}>
          <p className={cn('text-xs font-semibold', tokens.text)}>{t('feedbackTitle')}</p>
          <ul className={cn('mt-2 flex flex-col gap-1.5 text-sm', tokens.textSecondary)}>
            {result.feedback.map((f, i) => (
              <li key={i}>• {f.feedback}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {released && result.showCorrectAnswersAfterGrading && result.explanations?.length ? (
        <div className={cn('w-full rounded-xl border p-4 text-start', tokens.surfaceAlt, tokens.border)}>
          <p className={cn('text-xs font-semibold', tokens.text)}>{t('explanationsTitle')}</p>
          <ul className={cn('mt-2 flex flex-col gap-1.5 text-sm', tokens.textSecondary)}>
            {result.explanations.map((ex, i) => (
              <li key={i}>• {pickLocalized(ex.explanationAr, ex.explanationEn, locale)}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <Button variant="secondary" onClick={onExit} className="mt-2">
        {t('backToApplication')}
      </Button>
    </div>
  );
}
