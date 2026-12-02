import { setRequestLocale } from 'next-intl/server';
import { ServiceEditor } from '@/features/provider/components/services/ServiceEditor';
import { providerPageMeta } from '@/features/provider/lib/page-meta';

export const generateMetadata = ({ params }) => providerPageMeta(params, 'newService');

export default async function NewServicePage({ params }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ServiceEditor />;
}
