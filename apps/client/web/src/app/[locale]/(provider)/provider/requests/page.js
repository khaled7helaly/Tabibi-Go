import { setRequestLocale } from 'next-intl/server';
import { RequestsView } from '@/features/provider/components/requests/RequestsView';
import { providerPageMeta } from '@/features/provider/lib/page-meta';

export const generateMetadata = ({ params }) => providerPageMeta(params, 'requests');

export default async function ProviderRequestsPage({ params }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <RequestsView />;
}
