'use client';

import { useQuery } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import { useMemo } from 'react';
import { patientApi } from '../api/patient-api';
import { patientKeys } from '../api/query-keys';
import { DEMO_ENABLED, buildDemo } from '../lib/demo-data';

// One hook per data source. Components that use the same hook share one request (same query key).
// When the real answer is empty, the hook returns labelled test data instead (`isDemo: true`), see lib/demo-data.js.

function useDemo() {
  const locale = useLocale();
  return useMemo(() => buildDemo(locale), [locale]);
}

function withDemo(query, empty, demoValue) {
  if (DEMO_ENABLED && query.isSuccess && empty(query.data)) return { ...query, data: demoValue, isDemo: true };
  return query;
}

const emptyList = (data) => !data || data.length === 0;

export function useMyRequests() {
  const demo = useDemo();
  const query = useQuery({ queryKey: patientKeys.requests(), queryFn: ({ signal }) => patientApi.requests({ signal }) });
  return withDemo(query, emptyList, demo.requests);
}

export function useMyBookings() {
  const demo = useDemo();
  const query = useQuery({ queryKey: patientKeys.bookings(), queryFn: ({ signal }) => patientApi.bookings({ signal }) });
  return withDemo(query, emptyList, demo.bookings);
}

export function useMyNotifications() {
  const demo = useDemo();
  const query = useQuery({
    queryKey: patientKeys.notifications(),
    queryFn: ({ signal }) => patientApi.notifications({ signal }),
  });
  return withDemo(query, (data) => !data || data.items.length === 0, demo.notifications);
}

export function useFeaturedServices() {
  const demo = useDemo();
  const query = useQuery({
    queryKey: patientKeys.featuredServices(),
    queryFn: ({ signal }) => patientApi.featuredServices({ signal }),
    staleTime: 5 * 60_000,
  });
  return withDemo(query, emptyList, demo.services);
}

export function useUnreadMessages() {
  const demo = useDemo();
  const query = useQuery({
    queryKey: patientKeys.unreadMessages(),
    queryFn: ({ signal }) => patientApi.unreadMessages({ signal }),
    retry: false,
  });
  return withDemo(query, (data) => !data, demo.unreadMessages);
}

/** The few verified-provider faces shown in the hero (test data only; the API has no such list yet). */
export function useDemoProviders() {
  const demo = useDemo();
  return DEMO_ENABLED ? demo.providers : [];
}
