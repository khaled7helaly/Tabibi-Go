import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ServicesCatalogView } from '@/features/service-catalog/components/ServicesCatalogView';
import { SiteFooter } from '@/features/site/components/SiteFooter';

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'patient.catalog' });
  return {
    title: t('title'),
    description: t('subtitle'),
  };
}

export default async function PublicServicesPage({ params }) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <>
      <ServicesCatalogView />
      <SiteFooter locale={locale} />
    </>
  );
}
