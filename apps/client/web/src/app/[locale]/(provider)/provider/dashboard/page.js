import { getTranslations, setRequestLocale } from 'next-intl/server';
import { SessionBadge } from '@/features/auth/components/SessionBadge';

// Placeholder: the provider dashboard is a separate feature.
export default async function ProviderDashboardPage({ params }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('common.placeholder');

  return (
    <main id="main" className="mx-auto flex min-h-dvh w-full max-w-xl flex-col justify-center gap-6 px-6">
      <h1 className="text-[28px] leading-9 font-bold">{t('providerDashboard')}</h1>
      <p className="text-base leading-[26px] opacity-80">{t('soon')}</p>
      <SessionBadge />
    </main>
  );
}
