"use client";

import { useCallback, useEffect, useState } from "react";
import { extractErrorMessage } from "@/lib/utils/errors";
import type { BookingItem, PaginationMeta } from "@/types";
import { patientBookingsService } from "../services/patientBookings.service";

export function usePatientBookings(statusFilter: string, page: number) {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await patientBookingsService.listBookings({
        status: statusFilter || undefined,
        page,
        limit: 12
      });
      setBookings(res.data || []);
      setPagination(res.pagination || null);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    let active = true;
    patientBookingsService
      .listBookings({
        status: statusFilter || undefined,
        page,
        limit: 12
      })
      .then((res) => {
        if (!active) return;
        setBookings(res.data || []);
        setPagination(res.pagination || null);
        setError(null);
      })
      .catch((err) => {
        if (active) setError(extractErrorMessage(err));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, statusFilter]);

  return { bookings, pagination, isLoading, error, reload: load };
}
