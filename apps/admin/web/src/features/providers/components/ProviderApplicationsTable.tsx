/**
 * src/features/providers/components/ProviderApplicationsTable.tsx
 * ------------------------------------------------------------------
 * Provider applications queue table with status/profession filters,
 * loaded-page search, verification progress, and safe nested property lookup.
 */

import { useMemo, useRef } from 'react';
import {
  Eye,
  Search,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  CheckCircle2,
  Clock,
  FilterX,
  Inbox,
  AlertTriangle,
  Users,
} from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { toast } from 'sonner';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useProfessions } from '@/features/professions/hooks/useProfessions';
import { ROUTES } from '@/routes/paths';
import { formatDateTime, formatEnumLabel, getInitials } from '@/lib/format';
import { queryErrorMessage } from '@/lib/queryError';
import {
  PROVIDER_APPLICATION_STATUS_FILTERS,
  getStatusBadgeVariant,
  useProviderApplications,
} from '../hooks/useProviders';
import {
  getApplicationProfessionId,
  getApplicationProviderContact,
  getApplicationProviderName,
  type ProviderApplicationFilters,
  type ProviderApplicationStatus,
} from '../types';

interface ProviderApplicationsTableProps {
  filters: ProviderApplicationFilters;
  onFiltersChange: (next: ProviderApplicationFilters) => void;
}

const VERIFICATION_CHECKS = 4;

/**
 * Four-segment progress track: a fast, at-a-glance read of how many credential
 * checks (identity, license, experience, skills) have been verified.
 */
function VerificationProgress({ verified }: { verified: number }) {
  return (
    <div
      className="flex items-center gap-2"
      aria-label={`${verified} of ${VERIFICATION_CHECKS} credential checks verified`}
    >
      <div className="flex items-center gap-1" aria-hidden="true">
        {Array.from({ length: VERIFICATION_CHECKS }).map((_, index) => (
          <span
            key={index}
            className={`h-1.5 w-4 rounded-full transition-colors ${
              index < verified ? 'bg-primary' : 'bg-border'
            }`}
          />
        ))}
      </div>
      <span className="text-xs font-medium tabular-nums text-muted-foreground">
        {verified}/{VERIFICATION_CHECKS}
      </span>
    </div>
  );
}

export function ProviderApplicationsTable({
  filters,
  onFiltersChange,
}: ProviderApplicationsTableProps) {
  const location = useLocation();
  const { professions } = useProfessions('all');
  const searchQuery = filters.search ?? '';
  const refreshInFlightRef = useRef(false);

  const {
    applications,
    total,
    currentPage,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useProviderApplications({
    status: filters.status,
    professionId: filters.professionId,
    page: filters.page,
    limit: filters.limit,
  });

  const professionMap = useMemo(() => {
    const map = new Map<string, { nameEn: string; nameAr: string; code: string }>();
    for (const prof of professions) {
      map.set(prof.id, prof);
    }
    return map;
  }, [professions]);

  const filteredApplications = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    if (!needle) return applications;
    return applications.filter((app) => {
      const name = getApplicationProviderName(app).toLowerCase();
      const contact = getApplicationProviderContact(app);
      return (
        name.includes(needle) ||
        (contact.email?.toLowerCase().includes(needle) ?? false) ||
        (contact.phone?.toLowerCase().includes(needle) ?? false) ||
        app.id.toLowerCase().includes(needle)
      );
    });
  }, [applications, searchQuery]);

  const limit = filters.limit ?? 20;
  const totalPages = Math.max(1, Math.ceil(total / limit));

  const hasActiveFilters = Boolean(searchQuery.trim() || filters.status || filters.professionId);

  const resetFilters = () => {
    onFiltersChange({ page: 1, limit: filters.limit });
  };

  const refreshApplications = async () => {
    if (refreshInFlightRef.current) return;
    refreshInFlightRef.current = true;
    try {
      await refetch().unwrap();
      toast.success('Provider applications refreshed');
    } catch (refreshError) {
      toast.error(queryErrorMessage(refreshError, 'Failed to refresh provider applications'));
    } finally {
      refreshInFlightRef.current = false;
    }
  };

  const shownCount = filteredApplications.length;

  return (
    <Card>
      <CardContent className="p-4 space-y-4">
        {/* Toolbar: page search, server-side filters, reset, and isolated refresh */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-sm">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              aria-label="Filter the current page by name, email, phone or application id"
              placeholder="Filter current page by name, email, phone..."
              value={searchQuery}
              onChange={(e) => onFiltersChange({ ...filters, search: e.target.value })}
              className="ps-9"
            />
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:flex-wrap">
            <Select
              value={filters.status ?? 'all'}
              onValueChange={(value) =>
                onFiltersChange({
                  ...filters,
                  status: value === 'all' ? undefined : (value as ProviderApplicationStatus),
                  page: 1,
                })
              }
            >
              <SelectTrigger className="w-full sm:w-[190px]" aria-label="Filter by application status">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                {PROVIDER_APPLICATION_STATUS_FILTERS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={filters.professionId ?? 'all'}
              onValueChange={(value) =>
                onFiltersChange({
                  ...filters,
                  professionId: value === 'all' ? undefined : value,
                  page: 1,
                })
              }
            >
              <SelectTrigger className="w-full sm:w-[190px]" aria-label="Filter by profession">
                <SelectValue placeholder="All Professions" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Professions</SelectItem>
                {professions.map((prof) => (
                  <SelectItem key={prof.id} value={prof.id}>
                    {prof.nameEn || prof.nameAr}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                onClick={resetFilters}
                className="w-full shrink-0 text-muted-foreground sm:w-auto"
              >
                <FilterX className="me-1.5 h-4 w-4" />
                Clear filters
              </Button>
            )}

            <Button
              type="button"
              variant="outline"
              onClick={refreshApplications}
              disabled={isFetching}
              aria-label="Refresh applications"
              className="w-full shrink-0 sm:w-auto"
            >
              <RefreshCw className={`me-1.5 h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        {isError ? (
          <div className="flex items-start gap-3 rounded-md border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="flex-1">{queryErrorMessage(error, 'Failed to load provider applications')}</div>
            <Button variant="outline" size="sm" onClick={refreshApplications} disabled={isFetching}>
              <RefreshCw className={`me-1.5 h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
              Retry
            </Button>
          </div>
        ) : (
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Applicant</TableHead>
                  <TableHead>Profession</TableHead>
                  <TableHead>Verification Progress</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead className="text-end">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={`skeleton-${index}`}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Skeleton className="h-9 w-9 rounded-full" />
                          <div className="space-y-1.5">
                            <Skeleton className="h-3.5 w-32" />
                            <Skeleton className="h-3 w-44" />
                          </div>
                        </div>
                      </TableCell>
                      <TableCell><Skeleton className="h-3.5 w-20" /></TableCell>
                      <TableCell><Skeleton className="h-3.5 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-24 rounded-full" /></TableCell>
                      <TableCell><Skeleton className="h-3.5 w-28" /></TableCell>
                      <TableCell><Skeleton className="ms-auto h-8 w-20" /></TableCell>
                    </TableRow>
                  ))
                ) : filteredApplications.length === 0 ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={6} className="py-12">
                      <div className="flex flex-col items-center justify-center gap-2 text-center">
                        {hasActiveFilters ? (
                          <>
                            <FilterX className="h-8 w-8 text-muted-foreground/60" />
                            <p className="text-sm font-medium">No matching applications</p>
                            <p className="max-w-sm text-xs text-muted-foreground">
                              Try a different search term or clear the active filters.
                            </p>
                            <Button variant="outline" size="sm" className="mt-2" onClick={resetFilters}>
                              Clear filters
                            </Button>
                          </>
                        ) : (
                          <>
                            <Inbox className="h-8 w-8 text-muted-foreground/60" />
                            <p className="text-sm font-medium">No provider applications yet</p>
                            <p className="max-w-sm text-xs text-muted-foreground">
                              New onboarding applications will appear here for review.
                            </p>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredApplications.map((app) => {
                    const name = getApplicationProviderName(app);
                    const contact = getApplicationProviderContact(app);
                    const contactLine = contact.email || contact.phone || app.id;
                    const profId = getApplicationProfessionId(app);
                    const profObj =
                      typeof app.professionId === 'object' && app.professionId
                        ? app.professionId
                        : profId
                          ? professionMap.get(profId)
                          : undefined;
                    const profLabel = profObj?.nameEn || profObj?.nameAr || '—';

                    const verif = app.verification;
                    const verifiedChecks = verif
                      ? [verif.identity, verif.license, verif.experience, verif.skills].filter(
                          (state) => state === 'verified',
                        ).length
                      : 0;

                    return (
                      <TableRow key={app.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <span
                              aria-hidden="true"
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground"
                            >
                              {getInitials(name)}
                            </span>
                            <div className="min-w-0 max-w-[220px]">
                              <div className="truncate font-medium text-foreground">{name}</div>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <div
                                    className="truncate text-xs text-muted-foreground"
                                    tabIndex={0}
                                  >
                                    {contactLine}
                                  </div>
                                </TooltipTrigger>
                                <TooltipContent>{contactLine}</TooltipContent>
                              </Tooltip>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">{profLabel}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <VerificationProgress verified={verifiedChecks} />
                            {app.readyToApprove ? (
                              <Badge variant="success" className="gap-1">
                                <CheckCircle2 className="h-3 w-3" />
                                Ready
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="gap-1">
                                <Clock className="h-3 w-3" />
                                Incomplete
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={getStatusBadgeVariant(app.status)}>
                            {formatEnumLabel(app.status)}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                          {formatDateTime(app.submittedAt || app.createdAt)}
                        </TableCell>
                        <TableCell className="text-end">
                          <Button size="sm" variant="outline" asChild>
                            <Link
                              to={`${ROUTES.providerApplication(app.id)}${location.search}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Review ${name} in a new tab`}
                            >
                              <Eye className="me-1.5 h-3.5 w-3.5" />
                              Review
                            </Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Pagination */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-sm">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {shownCount > 0 ? (
                <>
                  Showing <span className="font-medium text-foreground">{shownCount}</span> of{' '}
                  <span className="font-medium text-foreground">{total}</span> application
                  {total === 1 ? '' : 's'}
                </>
              ) : (
                <>
                  <span className="font-medium text-foreground">{total}</span> application
                  {total === 1 ? '' : 's'} total
                </>
              )}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden text-xs text-muted-foreground sm:inline">
              Page {currentPage} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onFiltersChange({ ...filters, page: Math.max(1, currentPage - 1) })}
              disabled={currentPage <= 1 || isLoading}
            >
              <ChevronLeft className="h-4 w-4 me-1" />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                onFiltersChange({ ...filters, page: Math.min(totalPages, currentPage + 1) })
              }
              disabled={currentPage >= totalPages || isLoading}
            >
              Next
              <ChevronRight className="h-4 w-4 ms-1" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
