'use client';

import { useQuery } from '@tanstack/react-query';
import { patientApi } from '../api/patient-api';
import { patientKeys } from '../api/query-keys';

// One hook per data source. Components that use the same hook share one network request.
// Empty results show real empty states; errors surface to the component for retry.

export function useMyRequests() {
  return useQuery({
    queryKey: patientKeys.requests(),
    queryFn: ({ signal }) => patientApi.requests({ signal }),
  });
}

export function useMyBookings() {
  return useQuery({
    queryKey: patientKeys.bookings(),
    queryFn: ({ signal }) => patientApi.bookings({ signal }),
  });
}

export function useMyNotifications() {
  return useQuery({
    queryKey: patientKeys.notifications(),
    queryFn: ({ signal }) => patientApi.notifications({ signal }),
  });
}

export function useFeaturedServices() {
  return useQuery({
    queryKey: patientKeys.featuredServices(),
    queryFn: ({ signal }) => patientApi.featuredServices({ signal }),
    staleTime: 5 * 60_000,
  });
}

export function useUnreadMessages() {
  return useQuery({
    queryKey: patientKeys.unreadMessages(),
    queryFn: ({ signal }) => patientApi.unreadMessages({ signal }),
    // retry once — transient errors are common on this polling query
    retry: 1,
  });
}
