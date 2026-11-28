/**
 * src/features/patients/components/PatientVerificationsTable.tsx
 * ------------------------------------------------------------------
 * Patient verifications queue table with filters, pagination, and actions.
 */

'use client';

import { useState } from 'react';
import { Search, MoreHorizontal, Eye, Clock, Calendar, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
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
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';

import { toast } from 'sonner';
import { queryErrorMessage } from '@/lib/queryError';
import type { PatientVerificationListItem, PatientVerificationListParams } from '../types';
import {
  getVerificationStatusBadgeClass,
} from '../hooks/usePatients';

interface PatientVerificationsTableProps {
  verifications: PatientVerificationListItem[];
  currentPage: number;
  total: number;
  onPageChange: (page: number) => void;
  onFilterChange: (filters: PatientVerificationListParams) => void;
  initialFilters: PatientVerificationListParams;
  isLoading: boolean;
  onRowClick?: (verification: PatientVerificationListItem) => void;
  onApprove?: (id: string) => Promise<void>;
  onReject?: (id: string, reason: string) => Promise<void>;
}

const STATUS_OPTIONS: { value: 'pending' | 'verified' | 'rejected' | 'all'; label: string }[] = [
  { value: 'all', label: 'All Statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'verified', label: 'Verified' },
  { value: 'rejected', label: 'Rejected' },
];

export function PatientVerificationsTable({
  verifications,
  currentPage,
  total,
  onPageChange,
  onFilterChange,
  initialFilters,
  isLoading,
  onRowClick,
  onApprove,
  onReject,
}: PatientVerificationsTableProps) {
  const [localFilters, setLocalFilters] = useState<PatientVerificationListParams>(initialFilters);
  const [searchQuery, setSearchQuery] = useState('');
  const totalPages = Math.ceil(total / 20) || 1;
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [selectedVerification, setSelectedVerification] = useState<PatientVerificationListItem | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const filteredVerifications = searchQuery.trim()
    ? verifications.filter((v) => {
        const needle = searchQuery.trim().toLowerCase();
        return (
          (v.patient?.fullName?.toLowerCase().includes(needle) ?? false) ||
          (v.patient?.governorate?.toLowerCase().includes(needle) ?? false) ||
          v.id.toLowerCase().includes(needle)
        );
      })
    : verifications;

  const handleStatusChange = (value: PatientVerificationListParams['status']) => {
    const newFilters = { ...localFilters, status: value as PatientVerificationListParams['status'], page: 1 };
    setLocalFilters(newFilters);
    onFilterChange(newFilters);
  };

  const handleApprove = async (id: string) => {
    if (!onApprove) return;
    try {
      await onApprove(id);
    } catch (error) {
      toast.error(queryErrorMessage(error, 'Failed to approve verification'));
    }
  };

  const handleOpenReject = (verification: PatientVerificationListItem) => {
    setSelectedVerification(verification);
    setRejectionReason('');
    setRejectDialogOpen(true);
  };

  const handleConfirmReject = async () => {
    if (!selectedVerification || !onReject || !rejectionReason.trim()) return;
    setIsSubmitting(true);
    try {
      await onReject(selectedVerification.id, rejectionReason.trim());
      setRejectDialogOpen(false);
      setSelectedVerification(null);
    } catch (error) {
      console.error('Failed to reject:', error);
    } finally {
      setIsSubmitting(false);
    }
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
                  <TableHead className="w-12">Patient</TableHead>
                  <TableHead>Age</TableHead>
                  <TableHead>Governorate</TableHead>
                  <TableHead>Submissions</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-40">Submitted</TableHead>
                  <TableHead className="w-40">Reviewed</TableHead>
                  <TableHead className="w-12"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-28" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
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
    <>
      <Card>
        <CardContent className="p-4 space-y-4">
          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Filter current page by patient name or governorate..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
                aria-label="Search verifications by patient name"
              />
            </div>
            <div className="flex items-center gap-2">
              <Select value={localFilters.status || 'all'} onValueChange={(value) => handleStatusChange(value as 'pending' | 'verified' | 'rejected' | 'all')}>
                <SelectTrigger className="w-[160px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((option) => (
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
                  <TableHead className="w-12">Patient</TableHead>
                  <TableHead>Age</TableHead>
                  <TableHead>Gender</TableHead>
                  <TableHead>Governorate</TableHead>
                  <TableHead>Submissions</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-40">Submitted</TableHead>
                  <TableHead className="w-40">Reviewed</TableHead>
                  <TableHead className="w-12"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredVerifications.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                      No verifications found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredVerifications.map((verification) => (
                    <TableRow
                      key={verification.id}
                      onClick={() => onRowClick?.(verification)}
                      className={onRowClick ? 'cursor-pointer hover:bg-muted/50' : ''}
                    >
                      <TableCell className="font-medium">
                        {verification.patient?.fullName || <span className="text-muted-foreground">—</span>}
                      </TableCell>
                      <TableCell>
                        {verification.patient?.age !== null && verification.patient?.age !== undefined ? (
                          verification.patient.age
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {verification.patient?.gender ? (
                          <Badge variant="secondary" className="text-xs">
                            {verification.patient.gender.charAt(0).toUpperCase() + verification.patient.gender.slice(1)}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {verification.patient?.governorate || <span className="text-muted-foreground">—</span>}
                      </TableCell>
                      <TableCell className="text-center font-mono">{verification.totalSubmissions}</TableCell>
                      <TableCell>
                        <Badge className={getVerificationStatusBadgeClass(verification.status)}>
                          {verification.status.charAt(0).toUpperCase() + verification.status.slice(1)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Calendar className="h-3 w-3 text-muted-foreground" />
                          {format(parseISO(verification.createdAt), 'PP')}
                        </div>
                      </TableCell>
                      <TableCell>
                        {verification.reviewedAt ? (
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3 text-muted-foreground" />
                            {format(parseISO(verification.reviewedAt), 'PP')}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" aria-label="More actions">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>
                              {verification.patient?.fullName || 'Verification'}
                            </DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onRowClick?.(verification); }}>
                              <Eye className="mr-2 h-4 w-4" />
                              View Details
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            {verification.status === 'pending' && (
                              <>
                                <DropdownMenuItem
                                  onClick={() => handleApprove(verification.id)}
                                  className="text-green-600 focus:text-green-600"
                                >
                                  <CheckCircle className="mr-2 h-4 w-4" />
                                  Approve
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={(e) => { e.stopPropagation(); handleOpenReject(verification); }}
                                  className="text-red-600 focus:text-red-600"
                                >
                                  <XCircle className="mr-2 h-4 w-4" />
                                  Reject
                                </DropdownMenuItem>
                              </>
                            )}
                            {verification.status === 'rejected' && (
                              <DropdownMenuItem className="text-muted-foreground" disabled>
                                <AlertCircle className="mr-2 h-4 w-4" />
                                Rejected
                              </DropdownMenuItem>
                            )}
                            {verification.status === 'verified' && (
                              <DropdownMenuItem className="text-muted-foreground" disabled>
                                <CheckCircle className="mr-2 h-4 w-4" />
                                Verified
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
                ariaLabel="Verifications pagination"
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Reject Dialog */}
      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Reject Verification</DialogTitle>
            <DialogDescription>
              Provide a reason for rejecting this verification. The patient will see this reason.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-4">
            {selectedVerification && (
              <div className="space-y-2">
                <p className="text-sm">
                  <strong>Patient:</strong> {selectedVerification.patient?.fullName || 'Unknown'}
                </p>
                <p className="text-sm text-muted-foreground">
                  Submitted: {format(parseISO(selectedVerification.createdAt), 'PPp')}
                </p>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="rejectionReason">Rejection Reason (required)</Label>
              <Textarea
                id="rejectionReason"
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Enter the reason for rejection..."
                rows={4}
                required
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setRejectDialogOpen(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="button" onClick={handleConfirmReject} disabled={isSubmitting || !rejectionReason.trim()} variant="destructive">
              {isSubmitting ? 'Rejecting...' : 'Reject'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}