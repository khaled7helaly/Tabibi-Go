/**
 * src/features/services/hooks/useServices.ts
 * ------------------------------------------------------------------
 * Custom hooks for services with URL-synced filters, status helpers, and action hooks.
 */

import { useCallback } from 'react';
import { useSearchParams } from 'react-router';
import {
  useGetCatalogItemsQuery,
  useGetCatalogItemQuery,
  useCreateCatalogItemMutation,
  useUpdateCatalogItemMutation,
  useActivateCatalogItemMutation,
  useDeactivateCatalogItemMutation,
  useGetServiceCardsQuery,
  useGetServiceAccessesQuery,
  useGetServiceAccessQuery,
  useScheduleExamMutation,
  useUpdateExamMutation,
  useCompleteExamMutation,
  useCancelExamMutation,
  useApproveAccessMutation,
  useRejectAccessMutation,
  useRevokeAccessMutation,
} from '../api';
import type {
  ServiceCatalogListParams,
  ServiceCardListParams,
  ServiceAccessListParams,
  ServiceCatalogItem,
  ServiceCard,
  ServiceAccessListItem,
  ServiceAccessStatus,
  ServiceAccessDetail,
} from '../types';

export type { ServiceCatalogItem, ServiceCard, ServiceAccessListItem, ServiceAccessStatus, ServiceAccessDetail };

// ============= Service Catalog Helpers =============

export const getCatalogStatusBadgeClass = (isActive: boolean) => {
  return isActive
    ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
    : 'bg-gray-100 text-gray-800 dark:bg-gray-700/30 dark:text-gray-400';
};

export const getCatalogStatusLabel = (isActive: boolean) => (isActive ? 'Active' : 'Inactive');

// Service Catalog list hook with URL-synced filters
export function useCatalogList(initialFilters?: ServiceCatalogListParams) {
  const [searchParams, setSearchParams] = useSearchParams();

  const page = parseInt(searchParams.get('page') || '1', 10);
  const isActive = (searchParams.get('isActive') as ServiceCatalogListParams['isActive']) || 'all';
  const professionId = searchParams.get('professionId') || undefined;
  const q = searchParams.get('q') || undefined;

  const params: ServiceCatalogListParams = {
    page,
    limit: 20,
    isActive: isActive === 'all' ? undefined : isActive,
    professionId,
    q,
  };

  const { data, isLoading, isFetching, refetch, error } = useGetCatalogItemsQuery(params, {
    skip: !initialFilters && !searchParams.toString(),
  });

  const handleFilterChange = useCallback(
    (filters: ServiceCatalogListParams) => {
      const newParams = new URLSearchParams();
      if (filters.isActive && filters.isActive !== 'all') newParams.set('isActive', filters.isActive);
      if (filters.professionId) newParams.set('professionId', filters.professionId);
      if (filters.q) newParams.set('q', filters.q);
      if (filters.page && filters.page > 1) newParams.set('page', String(filters.page));
      setSearchParams(newParams, { replace: true });
    },
    [setSearchParams]
  );

  const handlePageChange = useCallback(
    (newPage: number) => {
      const newParams = new URLSearchParams(searchParams);
      if (newPage > 1) newParams.set('page', String(newPage));
      else newParams.delete('page');
      setSearchParams(newParams, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  return {
    items: data?.catalogItems || [],
    total: data?.total || 0,
    currentPage: data?.page || 1,
    isLoading,
    isFetching,
    refetch,
    error,
    currentFilters: { page, isActive: isActive as ServiceCatalogListParams['isActive'], professionId, q },
    handleFilterChange,
    handlePageChange,
  };
}

// Service Catalog detail hook
export function useCatalogDetail(id: string | null) {
  const { data, isLoading, refetch, error } = useGetCatalogItemQuery(id || '', {
    skip: !id,
  });

  return {
    item: data?.catalogItem || null,
    isLoading,
    refetch,
    error,
  };
}

// Service Catalog actions
export function useCatalogActions() {
  const [createCatalogItem] = useCreateCatalogItemMutation();
  const [updateCatalogItem] = useUpdateCatalogItemMutation();
  const [activateCatalogItem] = useActivateCatalogItemMutation();
  const [deactivateCatalogItem] = useDeactivateCatalogItemMutation();

  const handleCreate = useCallback(
    async (data: Parameters<typeof createCatalogItem>[0]) => {
      try {
        const result = await createCatalogItem(data).unwrap();
        return { success: true, item: result.catalogItem };
      } catch (error: unknown) {
        const err = error as { data?: { message?: string } };
        return { success: false, error: err.data?.message || 'Failed to create catalog item' };
      }
    },
    [createCatalogItem]
  );

  const handleUpdate = useCallback(
    async (id: string, data: Parameters<typeof updateCatalogItem>[0]['data']) => {
      try {
        const result = await updateCatalogItem({ id, data }).unwrap();
        return { success: true, item: result.catalogItem };
      } catch (error: unknown) {
        const err = error as { data?: { message?: string } };
        return { success: false, error: err.data?.message || 'Failed to update catalog item' };
      }
    },
    [updateCatalogItem]
  );

  const handleActivate = useCallback(
    async (id: string) => {
      try {
        const result = await activateCatalogItem(id).unwrap();
        return { success: true, item: result.catalogItem };
      } catch (error: unknown) {
        const err = error as { data?: { message?: string } };
        return { success: false, error: err.data?.message || 'Failed to activate catalog item' };
      }
    },
    [activateCatalogItem]
  );

  const handleDeactivate = useCallback(
    async (id: string) => {
      try {
        const result = await deactivateCatalogItem(id).unwrap();
        return { success: true, item: result.catalogItem };
      } catch (error: unknown) {
        const err = error as { data?: { message?: string } };
        return { success: false, error: err.data?.message || 'Failed to deactivate catalog item' };
      }
    },
    [deactivateCatalogItem]
  );

  return {
    createCatalogItem: handleCreate,
    updateCatalogItem: handleUpdate,
    activateCatalogItem: handleActivate,
    deactivateCatalogItem: handleDeactivate,
  };
}

// ============= Service Cards Helpers (Read-only) =============

export const getCardStatusBadgeClass = (status: ServiceCard['status']) => {
  switch (status) {
    case 'published':
      return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
    case 'draft':
      return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400';
    case 'unpublished':
      return 'bg-gray-100 text-gray-800 dark:bg-gray-700/30 dark:text-gray-400';
    default:
      return 'bg-gray-100 text-gray-800 dark:bg-gray-700/30 dark:text-gray-400';
  }
};

export function useServiceCardsList(initialFilters?: ServiceCardListParams) {
  const [searchParams, setSearchParams] = useSearchParams();

  const page = parseInt(searchParams.get('page') || '1', 10);
  const status = (searchParams.get('status') as ServiceCardListParams['status']) || 'all';
  const catalogId = searchParams.get('catalogId') || undefined;
  const providerId = searchParams.get('providerId') || undefined;

  const params: ServiceCardListParams = {
    page,
    limit: 20,
    status: status === 'all' ? undefined : status,
    catalogId,
    providerId,
  };

  const { data, isLoading, isFetching, refetch, error } = useGetServiceCardsQuery(params, {
    skip: !initialFilters && !searchParams.toString(),
  });

  const handleFilterChange = useCallback(
    (filters: ServiceCardListParams) => {
      const params = new URLSearchParams();
      if (filters.status && filters.status !== 'all') params.set('status', filters.status);
      if (filters.catalogId) params.set('catalogId', filters.catalogId);
      if (filters.providerId) params.set('providerId', filters.providerId);
      if (filters.page && filters.page > 1) params.set('page', String(filters.page));
      setSearchParams(params, { replace: true });
    },
    [setSearchParams]
  );

  const handlePageChange = useCallback(
    (newPage: number) => {
      const params = new URLSearchParams(searchParams);
      if (newPage > 1) params.set('page', String(newPage));
      else params.delete('page');
      setSearchParams(params, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  return {
    cards: data?.cards || [],
    total: data?.total || 0,
    currentPage: data?.page || 1,
    isLoading,
    isFetching,
    refetch,
    error,
    currentFilters: { page, status: status as ServiceCardListParams['status'], catalogId, providerId },
    handleFilterChange,
    handlePageChange,
  };
}

// ============= Service Accesses Helpers =============

export const getAccessStatusBadgeClass = (status: ServiceAccessStatus) => {
  switch (status) {
    case 'approved':
      return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
    case 'rejected':
      return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
    case 'revoked':
      return 'bg-gray-100 text-gray-800 dark:bg-gray-700/30 dark:text-gray-400';
    case 'in_assessment':
      return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400';
    case 'requested':
      return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400';
    default:
      return 'bg-gray-100 text-gray-800 dark:bg-gray-700/30 dark:text-gray-400';
  }
};

export const getAccessStatusLabel = (status: ServiceAccessStatus) => {
  return status.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase());
};

export const getExamStatusBadgeClass = (status: string) => {
  switch (status) {
    case 'completed':
      return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
    case 'scheduled':
      return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400';
    case 'cancelled':
      return 'bg-gray-100 text-gray-800 dark:bg-gray-700/30 dark:text-gray-400';
    default:
      return 'bg-gray-100 text-gray-800 dark:bg-gray-700/30 dark:text-gray-400';
  }
};

export const getExamResultBadgeClass = (result: string) => {
  switch (result) {
    case 'passed':
      return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
    case 'failed':
      return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
    case 'pending':
      return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400';
    default:
      return 'bg-gray-100 text-gray-800 dark:bg-gray-700/30 dark:text-gray-400';
  }
};

export function useServiceAccessesList(initialFilters?: ServiceAccessListParams) {
  const [searchParams, setSearchParams] = useSearchParams();

  const page = parseInt(searchParams.get('page') || '1', 10);
  const status = (searchParams.get('status') as ServiceAccessListParams['status']) || 'open';
  const catalogId = searchParams.get('catalogId') || undefined;
  const providerId = searchParams.get('providerId') || undefined;

  const params: ServiceAccessListParams = {
    page,
    limit: 20,
    status: status === 'all' ? undefined : status,
    catalogId,
    providerId,
  };

  const { data, isLoading, isFetching, refetch, error } = useGetServiceAccessesQuery(params, {
    skip: !initialFilters && !searchParams.toString(),
  });

  const handleFilterChange = useCallback(
    (filters: ServiceAccessListParams) => {
      const params = new URLSearchParams();
      if (filters.status && filters.status !== 'all') params.set('status', filters.status);
      if (filters.catalogId) params.set('catalogId', filters.catalogId);
      if (filters.providerId) params.set('providerId', filters.providerId);
      if (filters.page && filters.page > 1) params.set('page', String(filters.page));
      setSearchParams(params, { replace: true });
    },
    [setSearchParams]
  );

  const handlePageChange = useCallback(
    (newPage: number) => {
      const params = new URLSearchParams(searchParams);
      if (newPage > 1) params.set('page', String(newPage));
      else params.delete('page');
      setSearchParams(params, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  return {
    accesses: data?.accesses || [],
    total: data?.total || 0,
    currentPage: data?.page || 1,
    isLoading,
    isFetching,
    refetch,
    error,
    currentFilters: { page, status: status as ServiceAccessListParams['status'], catalogId, providerId },
    handleFilterChange,
    handlePageChange,
  };
}

// Service Access detail hook
export function useServiceAccessDetail(id: string | null) {
  const { data, isLoading, refetch, error } = useGetServiceAccessQuery(id || '', {
    skip: !id,
  });

  return {
    access: data ?? null,
    isLoading,
    refetch,
    error,
  };
}

// Service Access actions
export function useServiceAccessActions() {
  const [scheduleExam] = useScheduleExamMutation();
  const [updateExam] = useUpdateExamMutation();
  const [completeExam] = useCompleteExamMutation();
  const [cancelExam] = useCancelExamMutation();
  const [approveAccess] = useApproveAccessMutation();
  const [rejectAccess] = useRejectAccessMutation();
  const [revokeAccess] = useRevokeAccessMutation();

  const handleScheduleExam = useCallback(
    async (accessId: string, data: Parameters<typeof scheduleExam>[0]['data']) => {
      try {
        const result = await scheduleExam({ id: accessId, data }).unwrap();
        return { success: true, exam: result.practicalExam };
      } catch (error: unknown) {
        const err = error as { data?: { message?: string } };
        return { success: false, error: err.data?.message || 'Failed to schedule exam' };
      }
    },
    [scheduleExam]
  );

  const handleUpdateExam = useCallback(
    async (accessId: string, examId: string, data: Parameters<typeof updateExam>[0]['data']) => {
      try {
        const result = await updateExam({ id: accessId, examId, data }).unwrap();
        return { success: true, exam: result.practicalExam };
      } catch (error: unknown) {
        const err = error as { data?: { message?: string } };
        return { success: false, error: err.data?.message || 'Failed to update exam' };
      }
    },
    [updateExam]
  );

  const handleCompleteExam = useCallback(
    async (accessId: string, examId: string, data: Parameters<typeof completeExam>[0]['data']) => {
      try {
        const result = await completeExam({ id: accessId, examId, data }).unwrap();
        return { success: true, exam: result.practicalExam, access: result.access };
      } catch (error: unknown) {
        const err = error as { data?: { message?: string } };
        return { success: false, error: err.data?.message || 'Failed to complete exam' };
      }
    },
    [completeExam]
  );

  const handleCancelExam = useCallback(
    async (accessId: string, examId: string) => {
      try {
        const result = await cancelExam({ id: accessId, examId }).unwrap();
        return { success: true, exam: result.practicalExam };
      } catch (error: unknown) {
        const err = error as { data?: { message?: string } };
        return { success: false, error: err.data?.message || 'Failed to cancel exam' };
      }
    },
    [cancelExam]
  );

  const handleApproveAccess = useCallback(
    async (accessId: string) => {
      try {
        const result = await approveAccess(accessId).unwrap();
        return { success: true, access: result.access, card: result.card };
      } catch (error: unknown) {
        const err = error as { data?: { message?: string } };
        return { success: false, error: err.data?.message || 'Failed to approve access' };
      }
    },
    [approveAccess]
  );

  const handleRejectAccess = useCallback(
    async (accessId: string, rejectionReason: string) => {
      try {
        const result = await rejectAccess({ id: accessId, rejectionReason }).unwrap();
        return { success: true, access: result.access };
      } catch (error: unknown) {
        const err = error as { data?: { message?: string } };
        return { success: false, error: err.data?.message || 'Failed to reject access' };
      }
    },
    [rejectAccess]
  );

  const handleRevokeAccess = useCallback(
    async (accessId: string, revocationReason: string, currentPassword: string) => {
      try {
        const result = await revokeAccess({ id: accessId, data: { revocationReason, currentPassword } }).unwrap();
        return { success: true, access: result.access };
      } catch (error: unknown) {
        const err = error as { data?: { message?: string } };
        return { success: false, error: err.data?.message || 'Failed to revoke access' };
      }
    },
    [revokeAccess]
  );

  return {
    scheduleExam: handleScheduleExam,
    updateExam: handleUpdateExam,
    completeExam: handleCompleteExam,
    cancelExam: handleCancelExam,
    approveAccess: handleApproveAccess,
    rejectAccess: handleRejectAccess,
    revokeAccess: handleRevokeAccess,
  };
}