'use client';

import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { useLocale, useTranslations } from 'next-intl';
import { Alert } from '@/components/ui/Alert';
import { Button, buttonVariants } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Switch } from '@/components/ui/Switch';
import { Textarea } from '@/components/ui/Textarea';
import { tokens } from '@/components/ui/tokens';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils/cn';
import { areaLabel } from '../../constants/egypt-areas';
import { PROVIDER_ROUTES, setupStepRoute } from '../../constants/routes';
import { SERVICE_DURATIONS } from '../../constants/schedule';
import { apiFieldErrors, providerErrorMessage } from '../../lib/error-message';
import { SERVICE_PRICE_MAX, SERVICE_PRICE_MIN, serviceDefaults, serviceSchema, toServiceValues } from '../../schemas/service-schema';

const sameArea = (a, b) => a.governorate === b.governorate && a.city === b.city;

/** Create / edit a service. Areas are picked from the provider's own service areas. */
export function ServiceForm({ service, profileAreas, categories = [], onSubmit, submitLabel, notice }) {
  const t = useTranslations('provider.serviceForm');
  const tp = useTranslations('provider');
  const locale = useLocale();
  const [formError, setFormError] = useState(null);

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(serviceSchema),
    defaultValues: serviceDefaults(service, profileAreas),
    mode: 'onTouched',
  });
  const fieldError = (key) => (errors[key]?.message ? tp(errors[key].message) : null);

  async function submit(values) {
    setFormError(null);
    try {
      await onSubmit(toServiceValues(values));
    } catch (error) {
      apiFieldErrors(error).forEach(({ field }) => setError(field, { message: 'validation.server' }));
      setFormError(providerErrorMessage(error, tp));
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit(submit)} className="flex flex-col gap-6">
      {formError ? <Alert tone="error">{formError}</Alert> : null}
      {notice}

      <Field id="title" label={t('title')} hint={t('titleHint')} error={fieldError('title')}>
        {(a11y) => <Input {...a11y} maxLength={80} invalid={Boolean(errors.title)} {...register('title')} />}
      </Field>

      <Field id="description" label={t('description')} hint={t('descriptionHint')} error={fieldError('description')}>
        {(a11y) => <Textarea {...a11y} rows={5} maxLength={1000} invalid={Boolean(errors.description)} {...register('description')} />}
      </Field>

      <div className="grid gap-6 sm:grid-cols-2">
        <Field id="price" label={t('price')} hint={t('priceHint', { min: SERVICE_PRICE_MIN, max: SERVICE_PRICE_MAX })} error={fieldError('price')}>
          {(a11y) => (
            <div className="relative">
              <Input
                {...a11y}
                type="number"
                inputMode="numeric"
                min={SERVICE_PRICE_MIN}
                max={SERVICE_PRICE_MAX}
                dir="ltr"
                className="pe-14"
                invalid={Boolean(errors.price)}
                {...register('price', { valueAsNumber: true })}
              />
              <span aria-hidden="true" className={cn('pointer-events-none absolute inset-y-0 end-3.5 flex items-center text-sm', tokens.textMuted)}>
                {t('currency')}
              </span>
            </div>
          )}
        </Field>

        {categories.length ? (
          <Field id="categoryId" label={t('category')} error={fieldError('categoryId')}>
            {(a11y) => (
              <Select
                {...a11y}
                placeholder={t('categoryPlaceholder')}
                options={categories.map((item) => ({ value: item.id, label: item.name }))}
                {...register('categoryId')}
              />
            )}
          </Field>
        ) : null}
      </div>

      <Controller
        control={control}
        name="durationMinutes"
        render={({ field }) => (
          <fieldset>
            <legend className={cn('mb-2 text-sm leading-5 font-medium', tokens.textSecondary)}>{t('duration')}</legend>
            <div className="flex flex-wrap gap-2">
              {SERVICE_DURATIONS.map((minutes) => (
                <button
                  key={minutes}
                  type="button"
                  aria-pressed={field.value === minutes}
                  onClick={() => field.onChange(minutes)}
                  className={cn(
                    'h-9 rounded-full border px-3.5 text-sm font-medium tabular-nums transition-colors',
                    field.value === minutes ? tokens.chipActive : tokens.chip,
                    tokens.focusRing,
                  )}
                >
                  {t('minutes', { count: minutes })}
                </button>
              ))}
            </div>
            {fieldError('durationMinutes') ? <p className={cn('mt-1.5 text-sm', tokens.textError)}>{fieldError('durationMinutes')}</p> : null}
          </fieldset>
        )}
      />

      <Controller
        control={control}
        name="serviceAreas"
        render={({ field }) => (
          <fieldset>
            <legend className={cn('mb-2 text-sm leading-5 font-medium', tokens.textSecondary)}>{t('areas')}</legend>
            {profileAreas.length ? (
              <div className="flex flex-wrap gap-2">
                {profileAreas.map((area) => {
                  const selected = field.value.some((item) => sameArea(item, area));
                  return (
                    <button
                      key={`${area.governorate}:${area.city}`}
                      type="button"
                      aria-pressed={selected}
                      onClick={() =>
                        field.onChange(selected ? field.value.filter((item) => !sameArea(item, area)) : [...field.value, area])
                      }
                      className={cn(
                        'h-9 rounded-full border px-3.5 text-sm font-medium transition-colors',
                        selected ? tokens.chipActive : tokens.chip,
                        tokens.focusRing,
                      )}
                    >
                      {areaLabel(area, locale)}
                    </button>
                  );
                })}
              </div>
            ) : (
              <Alert
                tone="info"
                action={
                  <Link href={setupStepRoute('areas')} className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
                    {t('addAreas')}
                  </Link>
                }
              >
                {t('noAreas')}
              </Alert>
            )}
            {fieldError('serviceAreas') ? <p className={cn('mt-1.5 text-sm', tokens.textError)}>{fieldError('serviceAreas')}</p> : null}
          </fieldset>
        )}
      />

      <Controller
        control={control}
        name="publish"
        render={({ field }) => (
          <div className={cn('flex items-center gap-3 rounded-xl border p-3.5', tokens.border)}>
            <label htmlFor="service-publish" className="min-w-0 flex-1 cursor-pointer">
              <span className={cn('block text-sm leading-5 font-semibold', tokens.text)}>{t('publish')}</span>
              <span className={cn('block text-xs leading-[18px]', tokens.textMuted)}>{t('publishHint')}</span>
            </label>
            <Switch id="service-publish" checked={field.value} onCheckedChange={field.onChange} />
          </div>
        )}
      />

      <div className={cn('flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:items-center sm:justify-between', tokens.border)}>
        <Link href={PROVIDER_ROUTES.services} className={cn(buttonVariants({ variant: 'ghost', size: 'md' }), 'justify-center')}>
          {tp('actions.cancel')}
        </Link>
        <Button type="submit" variant="ink" size="md" loading={isSubmitting} className="sm:min-w-40">
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
