'use client';

import { Eye, EyeOff } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { MODERATION, PUBLICATION } from '../../constants/statuses';
import { useSetPublication } from '../../hooks/useServices';
import { providerErrorMessage } from '../../lib/error-message';

/** Show / hide a service for patients. Rejected or suspended services must be edited first. */
export function PublicationActions({ service, size = 'sm' }) {
  const t = useTranslations('provider.services');
  const tp = useTranslations('provider');
  const setPublication = useSetPublication();
  const blocked = service.moderationStatus === MODERATION.REJECTED || service.moderationStatus === MODERATION.SUSPENDED;
  if (blocked || service.publicationStatus === PUBLICATION.ARCHIVED) return null;

  const published = service.publicationStatus === PUBLICATION.PUBLISHED;
  const next = published ? PUBLICATION.HIDDEN : PUBLICATION.PUBLISHED;

  return (
    <Button
      variant="secondary"
      size={size}
      loading={setPublication.isPending}
      onClick={() =>
        setPublication.mutate(
          { id: service.id, publicationStatus: next },
          {
            onSuccess: () => toast.success(t(published ? 'hiddenToast' : 'publishedToast')),
            onError: (error) => toast.error(providerErrorMessage(error, tp)),
          },
        )
      }
    >
      {published ? (
        <EyeOff aria-hidden="true" className="size-4" strokeWidth={1.75} />
      ) : (
        <Eye aria-hidden="true" className="size-4" strokeWidth={1.75} />
      )}
      <span>
        {t(published ? 'hide' : 'publish')}
        <span className="sr-only"> — {service.title}</span>
      </span>
    </Button>
  );
}
