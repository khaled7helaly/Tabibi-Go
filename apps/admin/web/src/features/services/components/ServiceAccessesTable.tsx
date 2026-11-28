/**
 * src/features/services/components/ServiceAccessesTable.tsx
 * ------------------------------------------------------------------
 * Service Accesses table for provider access requests with exam scheduling and decisions.
 */

'use client';

import { useState, useCallback } from 'react';
import { Filter, CheckCircle, XCircle, UserMinus, Calendar, Eye, MoreHorizontal } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { Pagination } from '@/components/ui/pagination';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import {
  getAccessStatusBadgeClass,
  getAccessStatusLabel,
  getExamStatusBadgeClass,
  getExamResultBadgeClass,
  type ServiceAccessListItem,
  type ServiceAccessStatus,
} from '../hooks/useServices';
import type { ServiceAccessListParams } from '../types';

interface ServiceAccessesTableProps {
  accesses: ServiceAccessListItem[];
  currentPage: number;
  total: number;
  onPageChange: (page: number) => void;
  onFilterChange: (filters: ServiceAccessListParams) => void;
  initialFilters: ServiceAccessListParams;
  isLoading: boolean;
  onRowClick?: (access: ServiceAccessListItem) => void;
  onApprove: (id: string) => void;
  onReject: (id: string, reason: string) => void;
  onRevoke: (id: string, reason: string, password: string) => void;
  onScheduleExam: (accessId: string, data: { examType: 'online' | 'offline'; scheduledAt: string; meetingUrl?: string; location?: string; description?: string }) => void;
}

export function ServiceAccessesTable({
  accesses,
  currentPage,
  total,
  onPageChange,
  onFilterChange,
  initialFilters,
  isLoading,
  onRowClick,
  onApprove,
  onReject,
  onRevoke,
  onScheduleExam,
}: ServiceAccessesTableProps) {
  const [statusFilter, setStatusFilter] = useState<NonNullable<ServiceAccessListParams['status']>>(initialFilters.status || 'open');
  const [catalogFilter, setCatalogFilter] = useState(initialFilters.catalogId || '');
  const [providerFilter, setProviderFilter] = useState(initialFilters.providerId || '');
  const [selectedAccess, setSelectedAccess] = useState<ServiceAccessListItem | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [revokeDialogOpen, setRevokeDialogOpen] = useState(false);
  const [scheduleDialogOpen, setScheduleDialogOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [revokeReason, setRevokeReason] = useState('');
  const [revokePassword, setRevokePassword] = useState('');
  const [scheduleData, setScheduleData] = useState({
    examType: 'online' as 'online' | 'offline',
    scheduledAt: '',
    meetingUrl: '',
    location: '',
    description: '',
  });
  const [isSubmitting] = useState(false);

  const handleFilterChange = useCallback(() => {
    onFilterChange({
      status: statusFilter !== 'all' ? statusFilter : undefined,
      catalogId: catalogFilter && catalogFilter !== 'all' ? catalogFilter : undefined,
      providerId: providerFilter && providerFilter !== 'all' ? providerFilter : undefined,
      page: 1,
    });
  }, [onFilterChange, statusFilter, catalogFilter, providerFilter]);

  const handleApproveClick = (id: string) => {
    onApprove(id);
  };

  const handleRejectClick = (access: ServiceAccessListItem) => {
    setSelectedAccess(access);
    setRejectReason('');
    setRejectDialogOpen(true);
  };

  const handleConfirmReject = () => {
    if (selectedAccess && rejectReason.trim()) {
      onReject(selectedAccess.id, rejectReason);
      setRejectDialogOpen(false);
    }
  };

  const handleRevokeClick = (access: ServiceAccessListItem) => {
    setSelectedAccess(access);
    setRevokeReason('');
    setRevokePassword('');
    setRevokeDialogOpen(true);
  };

  const handleConfirmRevoke = () => {
    if (selectedAccess && revokeReason.trim() && revokePassword.trim()) {
      onRevoke(selectedAccess.id, revokeReason, revokePassword);
      setRevokeDialogOpen(false);
    }
  };

  const handleScheduleExamClick = (access: ServiceAccessListItem) => {
    setSelectedAccess(access);
    setScheduleData({
      examType: 'online',
      scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
      meetingUrl: '',
      location: '',
      description: '',
    });
    setScheduleDialogOpen(true);
  };

  const handleConfirmSchedule = () => {
    if (selectedAccess) {
      const data = {
        examType: scheduleData.examType,
        scheduledAt: scheduleData.scheduledAt,
        ...(scheduleData.examType === 'online' ? { meetingUrl: scheduleData.meetingUrl } : { location: scheduleData.location }),
        description: scheduleData.description || undefined,
      };
      onScheduleExam(selectedAccess.id, data);
      setScheduleDialogOpen(false);
    }
  };

  const totalPages = Math.ceil(total / 20);

  const canApprove = (status: ServiceAccessStatus) => status === 'in_assessment';
  const canReject = (status: ServiceAccessStatus) => status === 'requested' || status === 'in_assessment';
  const canRevoke = (status: ServiceAccessStatus) => status === 'approved';
  const canSchedule = (status: ServiceAccessStatus, requiresExam: boolean) => requiresExam && (status === 'requested' || status === 'in_assessment');

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Service Access Requests</CardTitle>
      </CardHeader>
      <CardContent>
        {/* Filters */}
        <form className="flex flex-col sm:flex-row gap-4 mb-4" onSubmit={(e) => { e.preventDefault(); handleFilterChange(); }}>
          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as NonNullable<ServiceAccessListParams['status']>)}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="open">Open (Requested + In Assessment)</SelectItem>
              <SelectItem value="requested">Requested</SelectItem>
              <SelectItem value="in_assessment">In Assessment</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
              <SelectItem value="revoked">Revoked</SelectItem>
              <SelectItem value="all">All</SelectItem>
            </SelectContent>
          </Select>
          <Select value={catalogFilter} onValueChange={setCatalogFilter}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Catalog" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Catalogs</SelectItem>
            </SelectContent>
          </Select>
          <Select value={providerFilter} onValueChange={setProviderFilter}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Provider" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Providers</SelectItem>
            </SelectContent>
          </Select>
          <Button type="submit"><Filter className="mr-2 h-4 w-4" /> Apply</Button>
        </form>

        {/* Table */}
        <div className="rounded-md border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Provider</TableHead>
                <TableHead>Service</TableHead>
                <TableHead>Requires Exam</TableHead>
                <TableHead>Latest Exam</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Requested At</TableHead>
                <TableHead>Reviewed At</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8">Loading...</TableCell>
                </TableRow>
              ) : accesses.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">No access requests found</TableCell>
                </TableRow>
              ) : (
                accesses.map(access => (
                  <TableRow key={access.id} onClick={() => onRowClick?.(access)} className="cursor-pointer hover:bg-muted/50">
                    <TableCell>
                      {access.provider ? (
                        <div>
                          <p className="font-medium">{access.provider.fullName}</p>
                          {access.provider.profession && (
                            <p className="text-xs text-muted-foreground">{access.provider.profession.nameAr} ({access.provider.profession.code})</p>
                          )}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {access.catalog ? (
                        <div>
                          <p className="font-medium">{access.catalog.nameEn}</p>
                          <p className="text-xs text-muted-foreground font-mono">{access.catalog.code}</p>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={access.catalog?.requiresPracticalExam ? 'default' : 'outline'}>
                        {access.catalog?.requiresPracticalExam ? 'Yes' : 'No'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {access.latestExam ? (
                        <div>
                          <Badge className={getExamStatusBadgeClass(access.latestExam.status)}>
                            {access.latestExam.status.charAt(0).toUpperCase() + access.latestExam.status.slice(1)}
                          </Badge>
                          {access.latestExam.result !== 'pending' && (
                            <Badge variant="outline" className={`ml-1 ${getExamResultBadgeClass(access.latestExam.result)}`}>
                              {access.latestExam.result.charAt(0).toUpperCase() + access.latestExam.result.slice(1)}
                            </Badge>
                          )}
                          {access.latestExam.scheduledAt && (
                            <p className="text-xs text-muted-foreground mt-1">
                              <Calendar className="inline h-3 w-3 mr-1" />
                              {new Date(access.latestExam.scheduledAt).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge className={getAccessStatusBadgeClass(access.status)}>
                        {getAccessStatusLabel(access.status)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {new Date(access.requestedAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      {access.reviewedAt ? new Date(access.reviewedAt).toLocaleDateString() : <span className="text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => { setSelectedAccess(access); setDetailOpen(true); }}>
                            <Eye className="mr-2 h-4 w-4" />
                            View Details
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          {canApprove(access.status) && (
                            <DropdownMenuItem onClick={() => handleApproveClick(access.id)} className="text-green-600">
                              <CheckCircle className="mr-2 h-4 w-4" />
                              Approve
                            </DropdownMenuItem>
                          )}
                          {canReject(access.status) && (
                            <DropdownMenuItem onClick={() => handleRejectClick(access)} className="text-red-600">
                              <XCircle className="mr-2 h-4 w-4" />
                              Reject
                            </DropdownMenuItem>
                          )}
                          {canRevoke(access.status) && (
                            <DropdownMenuItem onClick={() => handleRevokeClick(access)} className="text-orange-600">
                              <UserMinus className="mr-2 h-4 w-4" />
                              Revoke
                            </DropdownMenuItem>
                          )}
                          {access.catalog?.requiresPracticalExam && canSchedule(access.status, true) && (
                            <DropdownMenuItem onClick={() => handleScheduleExamClick(access)}>
                              <Calendar className="mr-2 h-4 w-4" />
                              Schedule Exam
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
          <div className="flex items-center justify-between mt-4">
            <span className="text-sm text-muted-foreground">
              Page {currentPage} of {totalPages} — {total} items
            </span>
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={onPageChange}
              showFirstLast
              showPrevNext
              ariaLabel="Accesses pagination"
            />
          </div>
        )}
      </CardContent>

      {/* Detail Dialog */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Access Request Details</DialogTitle>
          </DialogHeader>
          {selectedAccess && (
            <div className="space-y-4 py-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <p className="text-xs text-muted-foreground">Provider</p>
                  <p className="font-medium">{selectedAccess.provider?.fullName || '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Service</p>
                  <p className="font-medium">{selectedAccess.catalog?.nameEn || '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Service Code</p>
                  <p className="font-mono">{selectedAccess.catalog?.code || '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Requires Exam</p>
                  <Badge variant={selectedAccess.catalog?.requiresPracticalExam ? 'default' : 'outline'}>
                    {selectedAccess.catalog?.requiresPracticalExam ? 'Yes' : 'No'}
                  </Badge>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Status</p>
                  <Badge className={getAccessStatusBadgeClass(selectedAccess.status)}>
                    {getAccessStatusLabel(selectedAccess.status)}
                  </Badge>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Requested At</p>
                  <p>{new Date(selectedAccess.requestedAt).toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Reviewed At</p>
                  <p>{selectedAccess.reviewedAt ? new Date(selectedAccess.reviewedAt).toLocaleString() : '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Revoked At</p>
                  <p>{selectedAccess.revokedAt ? new Date(selectedAccess.revokedAt).toLocaleString() : '—'}</p>
                </div>
              </div>

              {selectedAccess.latestExam && (
                <div className="p-4 border rounded-lg bg-muted/30">
                  <p className="text-xs text-muted-foreground mb-2">Latest Exam</p>
                  <div className="grid gap-2 md:grid-cols-3">
                    <div>
                      <p className="text-xs text-muted-foreground">Status</p>
                      <Badge className={getExamStatusBadgeClass(selectedAccess.latestExam!.status)}>
                        {selectedAccess.latestExam!.status.charAt(0).toUpperCase() + selectedAccess.latestExam!.status.slice(1)}
                      </Badge>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Result</p>
                      <Badge className={getExamResultBadgeClass(selectedAccess.latestExam!.result)}>
                        {selectedAccess.latestExam!.result.charAt(0).toUpperCase() + selectedAccess.latestExam!.result.slice(1)}
                      </Badge>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Scheduled</p>
                      <p>{selectedAccess.latestExam!.scheduledAt ? new Date(selectedAccess.latestExam!.scheduledAt).toLocaleString() : '—'}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Access Request</DialogTitle>
            <DialogDescription>
              Please provide a reason for rejecting this access request. The provider will be notified.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Label htmlFor="rejectReason" className="block mb-2">Rejection Reason *</Label>
            <Textarea
              id="rejectReason"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Enter rejection reason..."
              rows={4}
              required
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectDialogOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleConfirmReject} disabled={isSubmitting || !rejectReason.trim()}>
              {isSubmitting ? 'Rejecting...' : 'Reject'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Revoke Dialog */}
      <Dialog open={revokeDialogOpen} onOpenChange={setRevokeDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Revoke Service Access</DialogTitle>
            <DialogDescription>
              This will revoke the provider's access to this service. This action requires your password for confirmation.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div>
              <Label htmlFor="revokeReason" className="block mb-2">Revocation Reason *</Label>
              <Textarea
                id="revokeReason"
                value={revokeReason}
                onChange={(e) => setRevokeReason(e.target.value)}
                placeholder="Enter revocation reason..."
                rows={3}
                required
              />
            </div>
            <div>
              <Label htmlFor="revokePassword" className="block mb-2">Current Password *</Label>
              <Input
                id="revokePassword"
                type="password"
                value={revokePassword}
                onChange={(e) => setRevokePassword(e.target.value)}
                placeholder="Enter your password to confirm"
                required
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRevokeDialogOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleConfirmRevoke} disabled={isSubmitting || !revokeReason.trim() || !revokePassword.trim()}>
              {isSubmitting ? 'Revoking...' : 'Revoke Access'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Schedule Exam Dialog */}
      <Dialog open={scheduleDialogOpen} onOpenChange={setScheduleDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Schedule Practical Exam</DialogTitle>
            <DialogDescription>
              Schedule a practical exam for this provider's access request.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div>
              <Label htmlFor="examType" className="block mb-2">Exam Type *</Label>
              <Select value={scheduleData.examType} onValueChange={(v) => setScheduleData({ ...scheduleData, examType: v as 'online' | 'offline' })}>
                <SelectTrigger id="examType">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="online">Online</SelectItem>
                  <SelectItem value="offline">Offline</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="scheduledAt" className="block mb-2">Scheduled Date & Time *</Label>
              <Input
                id="scheduledAt"
                type="datetime-local"
                value={scheduleData.scheduledAt}
                onChange={(e) => setScheduleData({ ...scheduleData, scheduledAt: e.target.value })}
                required
              />
            </div>
            {scheduleData.examType === 'online' && (
              <div>
                <Label htmlFor="meetingUrl" className="block mb-2">Meeting URL *</Label>
                <Input
                  id="meetingUrl"
                  type="url"
                  value={scheduleData.meetingUrl}
                  onChange={(e) => setScheduleData({ ...scheduleData, meetingUrl: e.target.value })}
                  placeholder="https://meet.example.com/..."
                  required
                />
              </div>
            )}
            {scheduleData.examType === 'offline' && (
              <div>
                <Label htmlFor="location" className="block mb-2">Location *</Label>
                <Input
                  id="location"
                  value={scheduleData.location}
                  onChange={(e) => setScheduleData({ ...scheduleData, location: e.target.value })}
                  placeholder="Clinic address, room number..."
                  required
                />
              </div>
            )}
            <div>
              <Label htmlFor="description" className="block mb-2">Description (Optional)</Label>
              <Textarea
                id="description"
                value={scheduleData.description}
                onChange={(e) => setScheduleData({ ...scheduleData, description: e.target.value })}
                placeholder="Additional instructions for the provider..."
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setScheduleDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleConfirmSchedule} disabled={isSubmitting || !scheduleData.scheduledAt || (scheduleData.examType === 'online' && !scheduleData.meetingUrl) || (scheduleData.examType === 'offline' && !scheduleData.location)}>
              {isSubmitting ? 'Scheduling...' : 'Schedule Exam'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}