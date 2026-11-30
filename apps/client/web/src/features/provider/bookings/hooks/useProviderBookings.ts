"use client";

import { useCallback, useEffect, useState } from "react";
import { extractErrorMessage } from "@/lib/utils/errors";
import type { BookingItem, PaginationMeta } from "@/types";
import { providerBookingsService } from "../services/providerBookings.service";

export function useProviderBookings(statusFilter: string, page: number) {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await providerBookingsService.listBookings({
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
    void load();
  }, [load]);

  return { bookings, pagination, isLoading, error, reload: load };
}
