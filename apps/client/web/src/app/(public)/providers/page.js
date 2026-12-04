import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ProvidersSearchView } from '@/features/providers/components/ProvidersSearchView';
import { SiteFooter } from '@/features/site/components/SiteFooter';

export async function generateMetadata({ params }) {
  const { locale } = await params || { locale: 'en' };
  return {
    title: 'Browse Providers | Tabibi Go',
    description: 'Find trusted healthcare professionals with real reviews and transparent pricing. All providers verified and approved.',
    openGraph: {
      title: 'Browse Verified Healthcare Providers',
      description: 'Find qualified nurses, therapists, and specialists for home care in Egypt',
      type: 'website',
    },
  };
}

export default async function ProvidersPage({ params, searchParams }) {
  const { locale } = (await params) || { locale: 'en' };
  const resolved = await searchParams;
  if (locale) setRequestLocale(locale);

  const initialProps = {
    initialQ: resolved?.q || '',
    initialGovernorate: resolved?.governorate || '',
    initialMinRating: resolved?.minRating || '',
    initialSort: resolved?.sort || 'rating',
  };

  return (
    <>
      <ProvidersSearchView {...initialProps} />
      <SiteFooter locale={locale} />
    </>
  );
}
