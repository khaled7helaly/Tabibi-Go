'use client';

import { useMemo } from 'react';
import { deriveAccountState } from '../lib/account-state';
import { computeSetupProgress } from '../lib/setup-progress';
import { useApplicationStatus } from './useApplication';
import { useRequirements } from './useDocuments';
import { useProviderProfile } from './useProviderProfile';
import { publishedCount, useMyServices } from './useServices';

/**
 * One place that answers "where does this provider stand?" for the banner, the inbox and the nav.
 * Queries are shared through the TanStack cache, so calling this in several components is cheap.
 */
export function useProviderStatus() {
  const profileQuery = useProviderProfile();
  const profile = profileQuery.data?.profile ?? null;
  const hasProfile = Boolean(profile);

  const requirementsQuery = useRequirements(hasProfile);
  const applicationQuery = useApplicationStatus(hasProfile);
  const servicesQuery = useMyServices(Boolean(profile?.isApproved));

  const requirements = useMemo(() => requirementsQuery.data ?? [], [requirementsQuery.data]);
  const application = applicationQuery.data?.application ?? null;
  const services = useMemo(() => servicesQuery.data ?? [], [servicesQuery.data]);

  const progress = useMemo(
    () => computeSetupProgress({ profile, requirements, application }),
    [profile, requirements, application],
  );
  const account = useMemo(
    () => deriveAccountState({ profile, progress, application, publishedServices: publishedCount(services) }),
    [profile, progress, application, services],
  );

  const isLoading =
    profileQuery.isPending ||
    (hasProfile && (requirementsQuery.isPending || applicationQuery.isPending)) ||
    (profile?.isApproved && servicesQuery.isPending);

  return {
    isLoading,
    isError: profileQuery.isError,
    error: profileQuery.error,
    refetch: profileQuery.refetch,
    email: profileQuery.data?.email ?? null,
    profile,
    requirements,
    application,
    services,
    progress,
    account,
  };
}
