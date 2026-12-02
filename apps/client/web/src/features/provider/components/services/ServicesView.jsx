'use client';

import { Lock, Plus, Stethoscope } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { buttonVariants } from '@/components/ui/Button';
import { Link } from '@/i18n/navigation';
import { PROVIDER_ROUTES } from '../../constants/routes';
import { useProviderProfile } from '../../hooks/useProviderProfile';
import { useMyServices } from '../../hooks/useServices';
import { accentTags } from '../common/accent';
import { EmptyState } from '../common/EmptyState';
import { PageHeader } from '../common/PageHeader';
import { QueryError } from '../common/QueryError';
import { ListSkeleton } from '../common/Skeletons';
import { ServiceCard } from './ServiceCard';

/** /provider/services — the provider's own services (created by them, reviewed by the admin). */
export function ServicesView() {
  const t = useTranslations('provider.services');
  const profileQuery = useProviderProfile();
  const approved = Boolean(profileQuery.data?.profile?.isApproved);
  const query = useMyServices(approved);
  const services = query.data ?? [];

  const newButton = approved ? (
    <Link href={PROVIDER_ROUTES.newService} className={buttonVariants({ variant: 'ink', size: 'md' })}>
      <Plus aria-hidden="true" className="size-4" strokeWidth={2} />
      {t('new')}
    </Link>
  ) : null;

  let body;
  if (profileQuery.isPending || (approved && query.isPending)) body = <ListSkeleton rows={3} />;
  else if (profileQuery.isError) body = <QueryError error={profileQuery.error} onRetry={profileQuery.refetch} />;
  else if (!approved) {
    body = (
      <EmptyState
        icon={Lock}
        title={t('locked.title')}
        description={t('locked.body')}
        action={
          <Link href={PROVIDER_ROUTES.setup} className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
            {t('locked.cta')}
          </Link>
        }
      />
    );
  } else if (query.isError) body = <QueryError error={query.error} onRetry={query.refetch} />;
  else if (!services.length) {
    body = <EmptyState icon={Stethoscope} title={t('empty.title')} description={t('empty.body')} action={newButton} />;
  } else {
    body = (
      <ul className="grid gap-4 xl:grid-cols-2">
        {services.map((service) => (
          <ServiceCard key={service.id} service={service} />
        ))}
      </ul>
    );
  }

  return (
    <>
      <PageHeader title={t.rich('title', accentTags)} subtitle={t('subtitle')} actions={services.length ? newButton : null} />
      {body}
    </>
  );
}
