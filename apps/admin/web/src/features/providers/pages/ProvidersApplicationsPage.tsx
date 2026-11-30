/**
 * src/features/providers/pages/ProvidersApplicationsPage.tsx
 * ------------------------------------------------------------------
 * Main page for reviewing provider onboarding applications.
 */

import { useCallback, useMemo } from 'react';
import { AlertTriangle } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { useAccess } from '@/hooks/useAccess';
import { ProviderApplicationsTable } from '../components/ProviderApplicationsTable';
import type { ProviderApplicationFilters, ProviderApplicationStatus } from '../types';

const STATUS_VALUES: ProviderApplicationStatus[] = [
  'submitted',
  'under_review',
  'interview_required',
  'approved',
  'rejected',
];

/**
 * Read the list filters from the URL so the queue is deep-linkable and the
 * "Back to Providers" action from the review page restores the exact
 * filters + page.
 */
function readPositiveInteger(value: string | null, fallback: number): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function readFilters(searchParams: URLSearchParams): ProviderApplicationFilters {
  const rawStatus = searchParams.get('status');
  const status = STATUS_VALUES.find((value) => value === rawStatus);
  const rawProfessionId = searchParams.get('professionId');
  const professionId = rawProfessionId && /^[a-f\d]{24}$/i.test(rawProfessionId) ? rawProfessionId : undefined;
  const search = searchParams.get('search') ?? undefined;
  const page = readPositiveInteger(searchParams.get('page'), 1);
  const limit = Math.min(100, readPositiveInteger(searchParams.get('limit'), 20));
  return { status, professionId, search, page, limit };
}

export function ProvidersApplicationsPage() {
  const { hasPermission } = useAccess();
  const canView = hasPermission('providers');
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = useMemo(() => readFilters(searchParams), [searchParams]);

  const setFilters = useCallback(
    (next: ProviderApplicationFilters) => {
      const params = new URLSearchParams();
      if (next.status) params.set('status', next.status);
      if (next.professionId) params.set('professionId', next.professionId);
      if (next.search) params.set('search', next.search);
      if (next.page && next.page > 1) params.set('page', String(next.page));
      if (next.limit && next.limit !== 20) params.set('limit', String(next.limit));
      setSearchParams(params, { replace: true });
    },
    [setSearchParams],
  );

  if (!canView) {
    return (
      <div className="py-12 text-center">
        <AlertTriangle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <h2 className="text-xl font-semibold mb-2">Access Restricted</h2>
        <p className="text-muted-foreground">
          You don&apos;t have permission to review provider applications.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Provider Applications</h1>
        <p className="text-muted-foreground mt-1">
          Verify credentials, inspect documents, schedule interviews &amp; exams, and approve
          providers
        </p>
      </div>

      <ProviderApplicationsTable filters={filters} onFiltersChange={setFilters} />
    </div>
  );
}
