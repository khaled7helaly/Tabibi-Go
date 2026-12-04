import { BriefcaseMedical, MapPin, ShieldCheck, Star } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { buttonVariants } from '@/components/ui/Button';
import { tokens } from '@/components/ui/tokens';
import { AUTH_ROUTES } from '@/features/auth/constants';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils/cn';
import { areaLabel } from '../../constants/egypt-areas';
import { toCardModel } from '../../lib/card-model';
import { formatNumber } from '../../lib/format';
import { publicProfilePath } from '../../lib/slug';
import { ProviderBadge } from '../card/ProviderBadge';
import { badgeLabels } from '../card/badge-labels';
import { PublicHeader } from './PublicHeader';
import { PublicServices } from './PublicServices';
import { RatingsSection } from './RatingsSection';

/**
 * Public provider page (server-rendered, cached 5 min). Shows only public fields:
 * name, photo, profession, bio, experience, areas, rating and published services.
 */
export async function PublicProfile({ provider, services, locale }) {
  const t = await getTranslations({ locale, namespace: 'provider.public' });
  const tCard = await getTranslations({ locale, namespace: 'provider.card' });
  const model = toCardModel({ provider });
  const labels = badgeLabels(tCard, model, locale);
  const areas = provider.serviceArea.map((area) => areaLabel(area, locale));
  // Until patient booking ships, the CTA signs the patient in and brings them back here.
  const bookHref = { pathname: AUTH_ROUTES.entry, query: { returnTo: publicProfilePath(provider) } };

  return (
    <>
      <PublicHeader />
      <main id="main" className="mx-auto w-full max-w-[1120px] px-4 pt-8 pb-20 sm:px-6 lg:pt-14">
        <section className="grid gap-10 md:grid-cols-[minmax(0,1fr)_340px] md:items-start lg:gap-16">
          <div className="min-w-0 md:pt-4">
            <p className={cn('inline-flex items-center gap-2 text-sm leading-5 font-semibold', tokens.textBrand)}>
              <ShieldCheck aria-hidden="true" className="size-4" strokeWidth={2} />
              {t('verified')}
            </p>
            <h1 className={cn('mt-3 text-[34px] leading-[1.2] font-semibold text-balance sm:text-[46px]', tokens.text)}>
              <span className="pv-accent">{provider.fullName}</span>
            </h1>
            <p className={cn('mt-2 text-lg leading-7', tokens.textSecondary)}>{labels.profession}</p>

            <ul className={cn('mt-6 flex flex-wrap gap-x-6 gap-y-3 text-sm leading-5', tokens.textSecondary)}>
              <li className="inline-flex items-center gap-1.5">
                <Star aria-hidden="true" className="size-4" strokeWidth={1.75} />
                {provider.ratingCount
                  ? t('rating', {
                      value: formatNumber(provider.ratingAvg, locale, { maximumFractionDigits: 1 }),
                      count: provider.ratingCount,
                    })
                  : t('noRating')}
              </li>
              <li className="inline-flex items-center gap-1.5">
                <BriefcaseMedical aria-hidden="true" className="size-4" strokeWidth={1.75} />
                {t('years', { count: provider.yearsOfExperience })}
              </li>
              {areas.length ? (
                <li className="inline-flex items-center gap-1.5">
                  <MapPin aria-hidden="true" className="size-4" strokeWidth={1.75} />
                  {t('areasCount', { count: areas.length })}
                </li>
              ) : null}
            </ul>

            {provider.bio ? (
              <p className={cn('mt-6 max-w-[62ch] text-base leading-7 whitespace-pre-line', tokens.text)}>{provider.bio}</p>
            ) : null}

            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={bookHref} className={buttonVariants({ variant: 'ink', size: 'md' })}>
                {t('book')}
              </Link>
            </div>

            {areas.length ? (
              <section aria-labelledby="public-areas" className="mt-10">
                <h2 id="public-areas" className={cn('text-sm leading-5 font-semibold', tokens.text)}>
                  {t('areasTitle')}
                </h2>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {areas.map((name) => (
                    <li key={name} className={cn('rounded-full border px-3 py-1 text-sm', tokens.border, tokens.textSecondary)}>
                      {name}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>

          <div className="pv-badge-panel">
            <ProviderBadge model={model} labels={labels} variant="public" flippable priority />
          </div>
        </section>

        <PublicServices services={services} locale={locale} />

        <RatingsSection providerId={provider._id || provider.id} />

        <p className={cn('mt-12 max-w-[70ch] rounded-2xl p-5 text-sm leading-6', tokens.surfaceAlt, tokens.textSecondary)}>
          {t('trust')}
        </p>
      </main>
    </>
  );
}
