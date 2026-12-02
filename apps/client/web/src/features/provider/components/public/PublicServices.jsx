import { Clock3 } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { tokens } from '@/components/ui/tokens';
import { cn } from '@/lib/utils/cn';
import { formatMoney } from '../../lib/format';

/** Published, approved services with price and duration (server component). */
export async function PublicServices({ services, locale }) {
  const t = await getTranslations({ locale, namespace: 'provider.public' });
  const ts = await getTranslations({ locale, namespace: 'provider.services' });
  if (!services.length) return null;

  return (
    <section aria-labelledby="public-services" className="mt-12">
      <h2 id="public-services" className={cn('text-xl leading-8 font-semibold', tokens.text)}>
        {t('servicesTitle')}
      </h2>
      <ul className="mt-4 grid gap-4 md:grid-cols-2">
        {services.map((service) => (
          <li key={service.id} className={cn('flex flex-col gap-2 rounded-2xl border p-5', tokens.surface, tokens.border)}>
            <div className="flex items-start justify-between gap-3">
              <h3 className={cn('text-base leading-6 font-semibold', tokens.text)}>{service.title}</h3>
              <p className={cn('shrink-0 text-base leading-6 font-semibold tabular-nums', tokens.text)}>
                {formatMoney(service.price, locale, service.currency)}
              </p>
            </div>
            <p className={cn('text-sm leading-6', tokens.textSecondary)}>{service.description}</p>
            <p className={cn('mt-auto flex items-center gap-1.5 pt-1 text-sm', tokens.textMuted)}>
              <Clock3 aria-hidden="true" className="size-4" strokeWidth={1.75} />
              {ts('minutes', { count: service.durationMinutes })}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
