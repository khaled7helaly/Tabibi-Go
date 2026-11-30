/**
 * src/features/staff/pages/StaffPage.tsx
 * ------------------------------------------------------------------
 * Main staff management page with URL-synced filters and detail view.
 */

'use client';

import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { Shield, X } from 'lucide-react';

import { StaffTable } from '../components/StaffTable';
import { StaffDetail } from '../components/StaffDetail';
import { useStaff } from '../hooks/useStaff';
import { useAccess } from '@/hooks/useAccess';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import type { Staff, StaffRole, StaffPermissions, StaffListParams } from '../types';

interface StaffPageProps {
  currentUserRole?: StaffRole;
  currentUserPermissions?: StaffPermissions;
}

export function StaffPage({ currentUserRole, currentUserPermissions }: StaffPageProps) {
  const access = useAccess();
  const resolvedRole = currentUserRole || access.role || 'admin';
  const resolvedPermissions: StaffPermissions = currentUserPermissions ?? (access.permissions as StaffPermissions);
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedStaff, setSelectedStaff] = useState<Staff | undefined>(undefined);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);

  // Parse URL params for filters
  const page = parseInt(searchParams.get('page') || '1', 10);
  const status = (searchParams.get('status') as StaffListParams['status']) || undefined;

  // Fetch staff with URL-synced filters
  const { staff, currentPage, total, isLoading, refetch } = useStaff({
    page,
    limit: 20,
    status,
  });

  const handleFilterChange = (filters: StaffListParams) => {
    const params = new URLSearchParams();
    if (filters.status) params.set('status', filters.status);
    if (filters.page && filters.page > 1) params.set('page', String(filters.page));
    setSearchParams(params, { replace: true });
  };

  const handlePageChange = (newPage: number) => {
    const params = new URLSearchParams(searchParams);
    if (newPage > 1) params.set('page', String(newPage));
    else params.delete('page');
    setSearchParams(params, { replace: true });
  };

  const handleCloseDetail = () => {
    setDetailDialogOpen(false);
    setSelectedStaff(undefined);
  };

  const handleRefresh = () => {
    refetch();
  };

  // Staff management requires owner or super-admin role
  const canManageStaff = resolvedRole === 'owner' || resolvedRole === 'super-admin';

  if (!canManageStaff) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Staff Management</h1>
            <p className="text-muted-foreground mt-1">Manage admin staff accounts and permissions</p>
          </div>
        </div>
        <div className="rounded-lg border p-6 text-center">
          <Shield className="mx-auto h-12 w-12 text-muted-foreground/50" />
          <h3 className="mt-4 text-lg font-medium">Access Denied</h3>
          <p className="mt-2 text-muted-foreground">
            You need to be an Owner or Super Admin to manage staff members.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Staff Management</h1>
          <p className="text-muted-foreground mt-1">Manage admin staff accounts and permissions</p>
        </div>
      </div>

      {/* Staff Table */}
      <StaffTable
        staff={staff}
        currentPage={currentPage}
        total={total}
        onPageChange={handlePageChange}
        onFilterChange={handleFilterChange}
        initialFilters={{ status, page }}
        isLoading={isLoading}
        currentUserRole={resolvedRole}
        currentUserPermissions={resolvedPermissions}
      />

      {/* Detail Dialog */}
      <Dialog open={detailDialogOpen} onOpenChange={setDetailDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between mb-4">
            <DialogTitle className="text-lg">Staff Details</DialogTitle>
            <Button variant="ghost" size="icon" onClick={handleCloseDetail}>
              <X className="h-4 w-4" />
            </Button>
          </div>
          <StaffDetail
            staff={selectedStaff}
            currentUserRole={resolvedRole}
            currentUserPermissions={resolvedPermissions}
            onClose={handleCloseDetail}
            onRefresh={handleRefresh}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}