import { notFound, permanentRedirect } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { getPublicProvider } from '@/features/provider/api/provider-server';
import { ProviderJsonLd, buildProviderJsonLd } from '@/features/provider/components/public/ProviderJsonLd';
import { PublicProfile } from '@/features/provider/components/public/PublicProfile';
import { areaLabel } from '@/features/provider/constants/egypt-areas';
import { absolutePhotoUrl } from '@/features/provider/lib/photo';
import { safeDecode } from '@/features/provider/lib/route-params';
import { idFromSlug, providerSlug, publicProfilePath } from '@/features/provider/lib/slug';
import { getPathname } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { SITE_URL } from '@/lib/site';

// Rendered on first visit, then served from cache and refreshed every 5 minutes (or by tag `provider:<id>`).
export const revalidate = 300;
export function generateStaticParams() {
  return [];
}

async function loadProvider(slug) {
  const id = idFromSlug(slug);
  return id ? getPublicProvider(id) : null;
}

function truncate(text, max) {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
}

export async function generateMetadata({ params }) {
  const { locale, slug } = await params;
  const data = await loadProvider(slug);
  if (!data) return { robots: { index: false } };

  const { provider } = data;
  const t = await getTranslations({ locale, namespace: 'provider.public' });
  const tCard = await getTranslations({ locale, namespace: 'provider.card' });
  const profession = tCard(`profession.${provider.profession?.key ?? 'other'}`);
  const areas = provider.serviceArea.slice(0, 3).map((area) => areaLabel(area, locale)).join(locale === 'ar' ? '، ' : ', ');
  const path = publicProfilePath(provider);
  const languages = Object.fromEntries(routing.locales.map((code) => [code, getPathname({ href: path, locale: code })]));
  const canonical = languages[locale];
  const title = t('metaTitle', { name: provider.fullName, profession });
  const description = provider.bio
    ? truncate(provider.bio, 155)
    : t('metaDescription', { name: provider.fullName, profession, areas: areas || t('egypt') });
  const image = { url: `/api/og/providers/${provider.id}`, width: 1200, height: 630, alt: title };

  return {
    title,
    description,
    alternates: { canonical, languages: { ...languages, 'x-default': languages[routing.defaultLocale] } },
    openGraph: {
      type: 'profile',
      title,
      description,
      url: canonical,
      siteName: t('siteName'),
      locale: locale === 'ar' ? 'ar_EG' : 'en_US',
      images: [image],
    },
    twitter: { card: 'summary_large_image', title, description, images: [image.url] },
  };
}

export default async function PublicProviderPage({ params }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const data = await loadProvider(slug);
  if (!data) notFound();
  const { provider, services } = data;

  // One URL per provider: old names and bare ids (QR codes) redirect to the current slug.
  if (safeDecode(slug) !== providerSlug(provider)) {
    permanentRedirect(encodeURI(getPathname({ href: publicProfilePath(provider), locale })));
  }

  const t = await getTranslations({ locale, namespace: 'provider.public' });
  const tCard = await getTranslations({ locale, namespace: 'provider.card' });
  const jsonLd = buildProviderJsonLd({
    provider,
    services,
    url: `${SITE_URL}${encodeURI(getPathname({ href: publicProfilePath(provider), locale }))}`,
    siteUrl: SITE_URL,
    siteName: t('siteName'),
    jobTitle: tCard(`profession.${provider.profession?.key ?? 'other'}`),
    photo: absolutePhotoUrl(provider.photoUrl),
    areas: provider.serviceArea.map((area) => areaLabel(area, locale)),
  });

  return (
    <>
      <PublicProfile provider={provider} services={services} locale={locale} />
      <ProviderJsonLd data={jsonLd} />
    </>
  );
}
