/**
 * src/features/patients/hooks/usePatients.ts
 * ------------------------------------------------------------------
 * Custom hooks for patients with URL-synced filters, status helpers, and action hooks.
 */

import { useCallback } from 'react';
import { useSearchParams } from 'react-router';
import { useAccess } from '@/hooks/useAccess';
import {
  useGetPatientsQuery,
  useGetPatientQuery,
  useGetVerificationsQuery,
  useGetVerificationQuery,
  useApproveVerificationMutation,
  useRejectVerificationMutation,
} from '../api/endpoints';
import type {
  PatientListParams,
  PatientListItem,
  PatientDetail,
  PatientIdentityStatus,
  PatientVerificationListParams,
  PatientVerificationListItem,
} from '../types';

export type { PatientListParams, PatientListItem, PatientDetail, PatientIdentityStatus, PatientVerificationListParams, PatientVerificationListItem };

// Status badge styling helpers
export const getIdentityStatusBadgeClass = (status: PatientIdentityStatus) => {
  switch (status) {
    case 'verified':
      return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
    case 'pending':
      return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400';
    case 'rejected':
      return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
    case 'none':
      return 'bg-gray-100 text-gray-800 dark:bg-gray-700/30 dark:text-gray-400';
    default:
      return 'bg-gray-100 text-gray-800 dark:bg-gray-700/30 dark:text-gray-400';
  }
};

export const getVerificationStatusBadgeClass = (status: 'pending' | 'verified' | 'rejected') => {
  switch (status) {
    case 'verified':
      return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
    case 'pending':
      return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400';
    case 'rejected':
      return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
    default:
      return 'bg-gray-100 text-gray-800 dark:bg-gray-700/30 dark:text-gray-400';
  }
};

export const getGenderLabel = (gender: PatientListItem['gender']) => {
  switch (gender) {
    case 'male':
      return 'Male';
    case 'female':
      return 'Female';
    case 'other':
      return 'Other';
    default:
      return '—';
  }
};

// Patients list hook with URL-synced filters
export function usePatientsList(initialFilters?: PatientListParams) {
  const { hasPermission } = useAccess();
  const canView = hasPermission('patients');
  const [searchParams, setSearchParams] = useSearchParams();

  // Parse URL params
  const page = parseInt(searchParams.get('page') || '1', 10);
  const identityStatus = (searchParams.get('identityStatus') as PatientListParams['identityStatus']) || 'all';

  const params: PatientListParams = {
    page,
    limit: 20,
    identityStatus: identityStatus === 'all' ? undefined : identityStatus,
    ...initialFilters,
  };

  const { data, isLoading, isFetching, refetch, error } = useGetPatientsQuery(params, {
    skip: !canView,
  });

  const handleFilterChange = useCallback(
    (filters: PatientListParams) => {
      const params = new URLSearchParams();
      const tab = searchParams.get('tab');
      if (tab) {
        params.set('tab', tab);
      }
      if (filters.identityStatus && filters.identityStatus !== 'all') {
        params.set('identityStatus', filters.identityStatus);
      }
      if (filters.page && filters.page > 1) {
        params.set('page', String(filters.page));
      }
      setSearchParams(params, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  const handlePageChange = useCallback(
    (newPage: number) => {
      const params = new URLSearchParams(searchParams);
      if (newPage > 1) {
        params.set('page', String(newPage));
      } else {
        params.delete('page');
      }
      setSearchParams(params, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  return {
    patients: canView ? data?.patients || [] : [],
    total: canView ? data?.total || 0 : 0,
    currentPage: data?.page || 1,
    isLoading: isLoading && canView,
    isFetching: isFetching && canView,
    refetch,
    error,
    currentFilters: { page, identityStatus: identityStatus as PatientIdentityStatus | 'all' },
    handleFilterChange,
    handlePageChange,
  };
}

// Patient detail hook
export function usePatientDetail(id: string | null) {
  const { data, isLoading, isFetching, refetch, error } = useGetPatientQuery(id || '', {
    skip: !id,
  });

  return {
    patient: data?.patient || null,
    isLoading,
    isFetching,
    refetch,
    error,
  };
}

// Verifications list hook with URL-synced filters
export function useVerificationsList(initialFilters?: PatientVerificationListParams) {
  const { hasPermission } = useAccess();
  const canView = hasPermission('patients');
  const [searchParams, setSearchParams] = useSearchParams();

  // Parse URL params
  const page = parseInt(searchParams.get('page') || '1', 10);
  const status = (searchParams.get('status') as PatientVerificationListParams['status']) || 'all';

  const params: PatientVerificationListParams = {
    page,
    limit: 20,
    status,
    ...initialFilters,
  };

  const { data, isLoading, isFetching, refetch, error } = useGetVerificationsQuery(params, {
    skip: !canView,
  });

  const handleFilterChange = useCallback(
    (filters: PatientVerificationListParams) => {
      const params = new URLSearchParams();
      const tab = searchParams.get('tab');
      if (tab) {
        params.set('tab', tab);
      }
      if (filters.status) {
        params.set('status', filters.status);
      }
      if (filters.page && filters.page > 1) {
        params.set('page', String(filters.page));
      }
      setSearchParams(params, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  const handlePageChange = useCallback(
    (newPage: number) => {
      const params = new URLSearchParams(searchParams);
      if (newPage > 1) {
        params.set('page', String(newPage));
      } else {
        params.delete('page');
      }
      setSearchParams(params, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  return {
    verifications: canView ? data?.verifications || [] : [],
    total: canView ? data?.total || 0 : 0,
    currentPage: data?.page || 1,
    isLoading: isLoading && canView,
    isFetching: isFetching && canView,
    refetch,
    error,
    currentFilters: { page, status: status as PatientVerificationListParams['status'] },
    handleFilterChange,
    handlePageChange,
  };
}

// Verification detail hook
export function useVerificationDetail(id: string | null) {
  const { data, isLoading, isFetching, refetch, error } = useGetVerificationQuery(id || '', {
    skip: !id,
  });

  return {
    detail: data ?? null,
    verification: data?.verification ?? null,
    patient: data?.patient ?? null,
    user: data?.user ?? null,
    history: data?.history ?? [],
    isLoading,
    isFetching,
    refetch,
    error,
  };
}

// Verification actions hooks
export function useVerificationActions() {
  const [approveVerification] = useApproveVerificationMutation();
  const [rejectVerification] = useRejectVerificationMutation();

  const handleApprove = useCallback(
    async (id: string) => {
      try {
        await approveVerification(id).unwrap();
        return { success: true };
      } catch (error: unknown) {
        const err = error as { data?: { message?: string } };
        return { success: false, error: err.data?.message || 'Failed to approve verification' };
      }
    },
    [approveVerification]
  );

  const handleReject = useCallback(
    async (id: string, rejectionReason: string) => {
      try {
        await rejectVerification({ id, data: { rejectionReason } }).unwrap();
        return { success: true };
      } catch (error: unknown) {
        const err = error as { data?: { message?: string } };
        return { success: false, error: err.data?.message || 'Failed to reject verification' };
      }
    },
    [rejectVerification]
  );

  return {
    approveVerification: handleApprove,
    rejectVerification: handleReject,
  };
}