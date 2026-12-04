'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { requestsApi } from '../services/requests-api';

export const patientRequestKeys = {
  all: ['patient-requests'],
  list: (filters = {}) => ['patient-requests', 'list', filters],
};

export function useMyPatientRequests(filters = {}, enabled = true) {
  return useQuery({
    queryKey: patientRequestKeys.list(filters),
    queryFn: () => requestsApi.listMyRequests(filters),
    enabled,
    staleTime: 15_000,
  });
}

export function useCreatePublicRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => requestsApi.createPublicRequest(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: patientRequestKeys.all });
    },
  });
}

export function useCreateDirectRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => requestsApi.createDirectRequest(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: patientRequestKeys.all });
    },
  });
}

export function useCancelPatientRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }) => requestsApi.cancelRequest(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: patientRequestKeys.all });
    },
  });
}
