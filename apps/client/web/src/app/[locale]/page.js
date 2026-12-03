import { getTranslations, setRequestLocale } from 'next-intl/server';
import { SessionBadge } from '@/features/auth/components/SessionBadge';
import { getPathname } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { SITE_URL } from '@/lib/site';

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'common.app' });
  const languages = Object.fromEntries(routing.locales.map((code) => [code, getPathname({ href: '/', locale: code })]));
  const canonical = languages[locale];
  return {
    title: { absolute: t('homeTitle') },
    description: t('description'),
    alternates: { canonical, languages: { ...languages, 'x-default': languages[routing.defaultLocale] } },
    openGraph: {
      type: 'website',
      title: t('homeTitle'),
      description: t('description'),
      url: canonical,
      siteName: t('name'),
      locale: locale === 'ar' ? 'ar_EG' : 'en_US',
      images: [{ url: '/api/og/providers/default', width: 1200, height: 630, alt: t('name') }],
    },
    twitter: { card: 'summary_large_image', title: t('homeTitle'), description: t('description'), images: ['/api/og/providers/default'] },
  };
}

// Placeholder home page (used to test post-auth redirects).
export default async function HomePage({ params }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('common.placeholder');
  const tApp = await getTranslations('common.app');
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Organization', '@id': `${SITE_URL}/#org`, name: tApp('name'), url: SITE_URL, description: tApp('description') },
      { '@type': 'WebSite', '@id': `${SITE_URL}/#site`, name: tApp('name'), url: SITE_URL, inLanguage: locale, publisher: { '@id': `${SITE_URL}/#org` } },
    ],
  };

  return (
    <main id="main" className="mx-auto flex min-h-dvh w-full max-w-xl flex-col justify-center gap-6 px-6">
      <h1 className="text-[28px] leading-9 font-bold">{t('home')}</h1>
      <p className="text-base leading-[26px] opacity-80">{t('soon')}</p>
      <SessionBadge />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
    </main>
  );
}
