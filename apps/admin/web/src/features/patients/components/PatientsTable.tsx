/**
 * src/features/patients/components/PatientsTable.tsx
 * ------------------------------------------------------------------
 * Patients list table with search, filters, pagination, and row actions.
 */

'use client';

import { useState } from 'react';
import { Search, Filter, MoreHorizontal, Eye, Calendar, MapPin, User, Shield } from 'lucide-react';
import { format, parseISO } from 'date-fns';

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
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import { Pagination } from '@/components/ui/pagination';
import { Skeleton } from '@/components/ui/skeleton';

import type { PatientListItem, PatientIdentityStatus, PatientListParams } from '../types';
import {
  getIdentityStatusBadgeClass,
  getGenderLabel,
} from '../hooks/usePatients';

interface PatientsTableProps {
  patients: PatientListItem[];
  currentPage: number;
  total: number;
  onPageChange: (page: number) => void;
  onFilterChange: (filters: PatientListParams) => void;
  initialFilters: PatientListParams;
  isLoading: boolean;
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
  initialFilters,
  isLoading,
  onRowClick,
}: PatientsTableProps) {
  const [localFilters, setLocalFilters] = useState<PatientListParams>(initialFilters);
  const [searchQuery, setSearchQuery] = useState('');
  const totalPages = Math.ceil(total / 20) || 1;

  const filteredPatients = searchQuery.trim()
    ? patients.filter((p) => {
        const needle = searchQuery.trim().toLowerCase();
        return (
          (p.fullName?.toLowerCase().includes(needle) ?? false) ||
          (p.governorate?.toLowerCase().includes(needle) ?? false) ||
          (p.user?.phoneMasked?.toLowerCase().includes(needle) ?? false) ||
          p.id.toLowerCase().includes(needle)
        );
      })
    : patients;

  const handleIdentityStatusChange = (value: PatientIdentityStatus | 'all') => {
    const newFilters = { ...localFilters, identityStatus: value === 'all' ? undefined : value, page: 1 };
    setLocalFilters(newFilters);
    onFilterChange(newFilters);
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-4">
          <div className="space-y-3">
            <div className="flex items-center gap-4">
              <Skeleton className="h-10 w-48" />
              <Skeleton className="h-10 w-48" />
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">Name</TableHead>
                  <TableHead>Gender</TableHead>
                  <TableHead>Governorate</TableHead>
                  <TableHead>Identity Status</TableHead>
                  <TableHead className="w-40">Created</TableHead>
                  <TableHead className="w-12"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-28" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-8" /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="p-4 space-y-4">
        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Filter current page by name, phone, or governorate..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
              aria-label="Search patients by name"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <Select value={localFilters.identityStatus || 'all'} onValueChange={handleIdentityStatusChange}>
              <SelectTrigger className="w-[180px]">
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
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">Name</TableHead>
                <TableHead>Gender</TableHead>
                <TableHead>Governorate</TableHead>
                <TableHead>Identity Status</TableHead>
                <TableHead className="w-40">Created</TableHead>
                <TableHead className="w-12"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredPatients.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    No patients found
                  </TableCell>
                </TableRow>
              ) : (
                filteredPatients.map((patient) => (
                  <TableRow
                    key={patient.id}
                    onClick={() => onRowClick?.(patient)}
                    className={onRowClick ? 'cursor-pointer hover:bg-muted/50' : ''}
                  >
                    <TableCell className="font-medium">
                      {patient.fullName || <span className="text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell>{getGenderLabel(patient.gender)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-muted-foreground" />
                        {patient.governorate || <span className="text-muted-foreground">—</span>}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={getIdentityStatusBadgeClass(patient.identityStatus)}>
                        {patient.identityStatus.charAt(0).toUpperCase() + patient.identityStatus.slice(1)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3 w-3 text-muted-foreground" />
                        {format(parseISO(patient.createdAt), 'PP')}
                      </div>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" aria-label="More actions">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>{patient.fullName || 'Patient'}</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onRowClick?.(patient); }}>
                            <Eye className="mr-2 h-4 w-4" />
                            View Details
                          </DropdownMenuItem>
                          {patient.user && (
                            <DropdownMenuItem>
                              <User className="mr-2 h-4 w-4" />
                              Account: {patient.user.isActive ? 'Active' : 'Inactive'}
                            </DropdownMenuItem>
                          )}
                          {patient.user && (
                            <DropdownMenuItem>
                              <Shield className="mr-2 h-4 w-4" />
                              Phone: {patient.user.phoneMasked}
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="pt-4">
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={onPageChange}
              showFirstLast
              showPrevNext
              aria-label="Patients pagination"
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}