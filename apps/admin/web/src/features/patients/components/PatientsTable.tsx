/**
 * src/features/patients/components/PatientsTable.tsx
 * ------------------------------------------------------------------
 * Patients list table with server-side search, filters, pagination, and detail actions.
 */

'use client';

import { Search, Filter, Eye, Calendar, MapPin, AlertCircle } from 'lucide-react';

import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Pagination } from '@/components/ui/pagination';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDateOnly } from '@/lib/format';
import { queryErrorMessage } from '@/lib/queryError';

import type { PatientListItem, PatientIdentityStatus, PatientListParams } from '../types';
import { getIdentityStatusBadgeClass, getGenderLabel, useDebouncedSearch } from '../hooks/usePatients';

interface PatientsTableProps {
  patients: PatientListItem[];
  currentPage: number;
  total: number;
  onPageChange: (page: number) => void;
  onFilterChange: (filters: PatientListParams) => void;
  onSearchChange: (search: string) => void;
  initialFilters: PatientListParams;
  isLoading: boolean;
  isFetching: boolean;
  error: unknown;
  onRetry: () => void;
  onRowClick?: (patient: PatientListItem) => void;
}

const IDENTITY_STATUS_OPTIONS: { value: PatientIdentityStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All Statuses' },
  { value: 'verified', label: 'Verified' },
  { value: 'pending', label: 'Pending' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'none', label: 'None' },
];

export function PatientsTable({
  patients,
  currentPage,
  total,
  onPageChange,
  onFilterChange,
  onSearchChange,
  initialFilters,
  isLoading,
  isFetching,
  error,
  onRetry,
  onRowClick,
}: PatientsTableProps) {
  const identityStatus = initialFilters.identityStatus || 'all';
  const totalPages = Math.ceil(total / 20) || 1;
  const hasFilters = Boolean(initialFilters.search || identityStatus !== 'all');
  const handleSearch = useDebouncedSearch(onSearchChange, 300, initialFilters.search || '');

  const handleIdentityStatusChange = (value: PatientIdentityStatus | 'all') => {
    onFilterChange({
      ...initialFilters,
      identityStatus: value === 'all' ? undefined : value,
      page: 1,
    });
  };

  if (isLoading) {
    return (
      <Card aria-busy="true" aria-label="Loading patients">
        <CardContent className="p-4">
          <div className="space-y-3">
            <div className="flex items-center gap-4">
              <Skeleton className="h-10 w-48" />
              <Skeleton className="h-10 w-48" />
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Gender</TableHead>
                  <TableHead>Governorate</TableHead>
                  <TableHead>Identity Status</TableHead>
                  <TableHead>Account</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="w-24">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {Array.from({ length: 5 }).map((_, index) => (
                  <TableRow key={index}>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-28" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-28" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 p-8 text-center" role="alert">
          <AlertCircle className="h-8 w-8 text-destructive" />
          <div>
            <h2 className="text-lg font-semibold">Unable to load patients</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {queryErrorMessage(error, 'Failed to load patients')}
            </p>
          </div>
          <Button variant="outline" onClick={onRetry}>Retry</Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card aria-busy={isFetching}>
      <CardContent className="space-y-4 p-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              key={initialFilters.search || ''}
              type="search"
              placeholder="Search by name, phone, or governorate..."
              defaultValue={initialFilters.search || ''}
              onChange={(event) => handleSearch(event.target.value)}
              className="ps-10"
              aria-label="Search patients by name, phone, or governorate"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            <Select value={identityStatus} onValueChange={handleIdentityStatusChange}>
              <SelectTrigger className="w-full sm:w-[180px]" aria-label="Filter by identity status">
                <SelectValue placeholder="Identity Status" />
              </SelectTrigger>
              <SelectContent>
                {IDENTITY_STATUS_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <p className="text-sm text-muted-foreground sm:ms-auto" aria-live="polite">
            {isFetching ? 'Updating…' : `${total} ${total === 1 ? 'patient' : 'patients'}`}
          </p>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Gender</TableHead>
                <TableHead>Governorate</TableHead>
                <TableHead>Identity Status</TableHead>
                <TableHead>Account</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="w-24">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {patients.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-10 text-center text-muted-foreground">
                    {hasFilters ? 'No patients match your search or filters.' : 'No patients found.'}
                  </TableCell>
                </TableRow>
              ) : (
                patients.map((patient) => (
                  <TableRow key={patient.id}>
                    <TableCell className="font-medium">
                      {patient.fullName || <span className="text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell className="font-mono text-sm">
                      {patient.user?.phoneMasked || <span className="text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell>{getGenderLabel(patient.gender)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
                        {patient.governorate || <span className="text-muted-foreground">—</span>}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={getIdentityStatusBadgeClass(patient.identityStatus)}>
                        {patient.identityStatus.charAt(0).toUpperCase() + patient.identityStatus.slice(1)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {patient.user ? (
                        <Badge variant={patient.user.isActive ? 'default' : 'secondary'}>
                          {patient.user.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground">No account</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 whitespace-nowrap">
                        <Calendar className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
                        {formatDateOnly(patient.createdAt)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onRowClick?.(patient)}
                        aria-label={`View ${patient.fullName || 'patient'} details`}
                      >
                        <Eye className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {totalPages > 1 && (
          <div className="pt-4">
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={onPageChange}
              showFirstLast
              showPrevNext
              ariaLabel="Patients pagination"
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
