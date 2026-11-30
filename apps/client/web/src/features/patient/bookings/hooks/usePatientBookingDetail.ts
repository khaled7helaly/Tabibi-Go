"use client";

import { useCallback, useEffect, useState } from "react";
import { extractErrorMessage } from "@/lib/utils/errors";
import type { BookingItem } from "@/types";
import { patientBookingsService } from "../services/patientBookings.service";

export function usePatientBookingDetail(bookingId: string) {
  const [booking, setBooking] = useState<BookingItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await patientBookingsService.getBookingDetail(bookingId);
      setBooking(res.data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    void load();
  }, [load]);

  return { booking, isLoading, error, reload: load };
}
