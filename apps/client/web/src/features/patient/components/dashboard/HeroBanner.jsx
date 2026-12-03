'use client';

import { ArrowRight, Star, Stethoscope } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { tokens } from '@/components/ui/tokens';
import { ProviderAvatar } from '@/features/provider/components/common/ProviderAvatar';
import { formatMoney, formatNumber } from '@/features/provider/lib/format';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils/cn';
import { PATIENT_ROUTES, serviceRoute } from '../../constants/routes';
import { useDemoProviders, useFeaturedServices } from '../../hooks/usePatientData';
import { patientTokens } from '../../styles/patient-tokens';
import { DemoBadge } from '../common/states';
import { DemoArt } from './DemoArt';

// One long flat line with two wide, realistic heartbeats (P wave, sharp R spike, T wave) and long flat spaces between them.
const PULSE_PATH = 'M0 250 H230 C240 250 245 232 258 232 C270 232 274 250 288 250 H312 L322 262 L342 140 L362 300 L376 250 H406 C426 250 434 214 458 214 C482 214 490 250 512 250 H650 C660 250 665 232 678 232 C690 232 694 250 708 250 H732 L742 262 L762 140 L782 300 L796 250 H826 C846 250 854 214 878 214 C902 214 910 250 932 250 H1000';

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(true);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReduced(query.matches);
    const onChange = () => setReduced(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

/** Decorative circle and heartbeat line. The beat runs along the line by itself, over and over (wide spacing). */
function PulseArt() {
  const reduced = usePrefersReducedMotion();
  return (
    <>
      <svg
        aria-hidden="true"
        viewBox="0 0 1000 340"
        fill="none"
        preserveAspectRatio="none"
        className="pt-hero-art pointer-events-none absolute inset-0 size-full opacity-25 rtl:-scale-x-100"
      >
        <circle cx="840" cy="70" r="150" stroke="currentColor" strokeWidth="1.5" />
        <path d={PULSE_PATH} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {/* The monitor trace: the line is drawn from left to right like an ECG screen, brightest at the drawing point, then fades and starts again. Teal only, no white. */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1000 340"
        fill="none"
        preserveAspectRatio="none"
        className="pt-hero-art pointer-events-none absolute inset-0 size-full rtl:-scale-x-100"
      >
        <defs>
          <linearGradient id="pt-pulse-glow" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1000" y2="0">
            <stop offset="0" stopColor="#2fb9a8" stopOpacity="0.35" />
            <stop offset="1" stopColor="#8ff3e3" stopOpacity="1" />
          </linearGradient>
        </defs>
        {reduced ? null : (
          <path
            d={PULSE_PATH}
            pathLength="1"
            stroke="url(#pt-pulse-glow)"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="pt-pulse-glow"
          />
        )}
      </svg>
    </>
  );
}

/** Teal banner: headline, "Browse services", and up to two services (real ones, or labelled test data while there are none). */
export function HeroBanner() {
  const t = useTranslations('patient.hero');
  const locale = useLocale();
  const services = useFeaturedServices();
  const providers = useDemoProviders();
  const items = services.data ?? [];
  const demo = Boolean(services.isDemo);

  return (
    <section aria-label={t('label')} className={cn('relative overflow-hidden rounded-3xl p-5 lg:p-6', patientTokens.hero)}>
      <PulseArt />

      <div className="relative z-10 grid items-center gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-3 lg:col-span-6">
          <h1 className="text-2xl leading-8 font-semibold text-balance lg:text-[28px] lg:leading-9">{t('title')}</h1>
          <p className={cn('max-w-2xl text-sm leading-5', patientTokens.heroText)}>{t('body')}</p>
          <div className="pt-1">
            <Link
              href={PATIENT_ROUTES.browse}
              className={cn(
                'inline-flex min-h-10 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold',
                patientTokens.heroButton,
                tokens.focusRing,
              )}
            >
              {t('cta')}
              <ArrowRight aria-hidden="true" className="size-4 rtl:-scale-x-100" />
            </Link>
          </div>
          {demo && providers.length > 0 ? (
            <div className="flex items-center gap-3 pt-2">
              <span className="flex -space-x-1.5 rtl:space-x-reverse" aria-hidden="true">
                {providers.map((provider) => (
                  <ProviderAvatar key={provider.id} name={provider.name} photoUrl={null} size={28} className="ring-2 ring-[#00585d]" />
                ))}
              </span>
              <span className="font-mono text-xs font-medium text-white/85">
                {t('providers', { count: 12, area: t('area') })}
              </span>
            </div>
          ) : null}
        </div>

        {items.length > 0 ? (
          <ul className="flex flex-col items-center justify-end gap-4 sm:flex-row lg:col-span-6">
            {items.map((service, index) => (
              <li
                key={service.id}
                className={cn(
                  'pt-hero-card relative w-full max-w-56 rounded-2xl p-3 shadow-xl',
                  patientTokens.heroCard,
                  index % 2 === 0 ? '-rotate-3' : 'rotate-3',
                )}
              >
                {demo && index === 0 ? <DemoBadge className="absolute -top-3 start-3 z-10" /> : null}
                <Link href={serviceRoute(service.id)} className={cn('block rounded-xl', tokens.focusRing)}>
                  <span className={cn('flex h-20 items-center justify-center overflow-hidden rounded-xl', patientTokens.toneBrand)}>
                    {service.art ? (
                      <DemoArt kind={service.art} />
                    ) : (
                      <Stethoscope aria-hidden="true" className="size-8" strokeWidth={1.5} />
                    )}
                  </span>
                  <span className="mt-2.5 block px-1 text-[15px] leading-5 font-semibold">{service.title}</span>
                  <span className="mt-1 flex items-center justify-between gap-2 px-1 pb-1 font-mono text-xs font-medium">
                    <span className={tokens.textBrand}>
                      {t('from', {
                        price: locale === 'ar' ? formatMoney(service.price, locale, service.currency) : `${service.price} ${service.currency}`,
                      })}
                    </span>
                    {service.ratingAvg > 0 ? (
                      <span className={cn('inline-flex items-center gap-1', tokens.textMuted)}>
                        <Star aria-hidden="true" className="size-3.5 fill-current" />
                        {formatNumber(service.ratingAvg, locale, { maximumFractionDigits: 1 })}
                      </span>
                    ) : null}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}
