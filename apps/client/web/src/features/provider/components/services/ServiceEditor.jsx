'use client';

import { Archive } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { useRouter } from '@/i18n/navigation';
import { PROVIDER_ROUTES } from '../../constants/routes';
import { MODERATION, PUBLICATION } from '../../constants/statuses';
import { useProviderProfile } from '../../hooks/useProviderProfile';
import { useCreateService, useMyServices, useServiceCategories, useSetPublication, useUpdateService } from '../../hooks/useServices';
import { providerErrorMessage } from '../../lib/error-message';
import { serviceState } from '../../lib/service-state';
import { accentTags } from '../common/accent';
import { PageHeader } from '../common/PageHeader';
import { QueryError } from '../common/QueryError';
import { ListSkeleton } from '../common/Skeletons';
import { ServiceForm } from './ServiceForm';
import { ServiceStatus } from './ServiceStatus';

/** /provider/services/new and /provider/services/[id]. */
export function ServiceEditor({ serviceId = null }) {
  const t = useTranslations('provider.services');
  const tp = useTranslations('provider');
  const router = useRouter();
  const profileQuery = useProviderProfile();
  const profile = profileQuery.data?.profile ?? null;
  const approved = Boolean(profile?.isApproved);
  const servicesQuery = useMyServices(approved && Boolean(serviceId));
  const categoriesQuery = useServiceCategories(approved);
  const create = useCreateService();
  const update = useUpdateService();
  const archive = useSetPublication();

  const isEdit = Boolean(serviceId);
  const service = isEdit ? (servicesQuery.data ?? []).find((item) => item.id === serviceId) : null;
  const header = (
    <PageHeader
      backHref={PROVIDER_ROUTES.services}
      backLabel={t('back')}
      title={t.rich(isEdit ? 'editTitle' : 'newTitle', accentTags)}
      subtitle={isEdit ? null : t('newSubtitle')}
      actions={service ? <ServiceStatus service={service} /> : null}
    />
  );

  if (profileQuery.isPending || (isEdit && servicesQuery.isPending) || categoriesQuery.isPending) {
    return (
      <div className="mx-auto w-full max-w-[680px]">
        {header}
        <ListSkeleton rows={4} />
      </div>
    );
  }
  if (profileQuery.isError) return <QueryError error={profileQuery.error} onRetry={profileQuery.refetch} />;
  if (!approved) {
    return (
      <div className="mx-auto w-full max-w-[680px]">
        {header}
        <Alert tone="info">{t('locked.body')}</Alert>
      </div>
    );
  }
  if (isEdit && !service) {
    return (
      <div className="mx-auto w-full max-w-[680px]">
        {header}
        <Alert tone="error">{t('notFound')}</Alert>
      </div>
    );
  }

  const state = service ? serviceState(service) : null;
  const notice = service ? (
    state.reason ? (
      <Alert tone={state.tone === 'error' ? 'error' : 'warning'}>{t('reason', { reason: state.reason })}</Alert>
    ) : service.moderationStatus === MODERATION.APPROVED ? (
      <Alert tone="info">{t('reReview')}</Alert>
    ) : null
  ) : (
    <Alert tone="info">{t('reviewNote')}</Alert>
  );

  async function onSubmit(values) {
    if (isEdit) {
      await update.mutateAsync({ id: service.id, values });
      toast.success(t('updatedToast'));
    } else {
      await create.mutateAsync(values);
      toast.success(t('createdToast'));
    }
    router.push(PROVIDER_ROUTES.services);
  }

  return (
    <div className="mx-auto w-full max-w-[680px]">
      {header}
      <ServiceForm
        service={service}
        profileAreas={profile.serviceArea}
        categories={categoriesQuery.data ?? []}
        onSubmit={onSubmit}
        submitLabel={isEdit ? t('saveChanges') : t('create')}
        notice={notice}
      />
      {isEdit && service.publicationStatus !== PUBLICATION.ARCHIVED ? (
        <div className="mt-6 flex justify-start">
          <Button
            variant="ghost"
            size="sm"
            loading={archive.isPending}
            onClick={() =>
              archive.mutate(
                { id: service.id, publicationStatus: PUBLICATION.ARCHIVED },
                {
                  onSuccess: () => {
                    toast.success(t('archivedToast'));
                    router.push(PROVIDER_ROUTES.services);
                  },
                  onError: (error) => toast.error(providerErrorMessage(error, tp)),
                },
              )
            }
          >
            <Archive aria-hidden="true" className="size-4" strokeWidth={1.75} />
            {t('archive')}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
