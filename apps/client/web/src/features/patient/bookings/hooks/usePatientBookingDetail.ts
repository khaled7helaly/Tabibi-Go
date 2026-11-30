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
    let active = true;
    patientBookingsService
      .getBookingDetail(bookingId)
      .then((res) => {
        if (!active) return;
        setBooking(res.data);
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
  }, [bookingId]);

  return { booking, isLoading, error, reload: load };
}
