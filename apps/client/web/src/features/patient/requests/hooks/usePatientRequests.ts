"use client";

import { useCallback, useEffect, useState } from "react";
import { extractErrorMessage } from "@/lib/utils/errors";
import type { PaginationMeta, PatientRequestItem } from "@/types";
import { patientRequestsService } from "../services/patientRequests.service";

export function usePatientRequests(page = 1) {
  const [requests, setRequests] = useState<PatientRequestItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await patientRequestsService.listRequests(page, 12);
      setRequests(res.data || []);
      setPagination(res.pagination || null);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [page]);

  useEffect(() => {
    let active = true;
    patientRequestsService
      .listRequests(page, 12)
      .then((res) => {
        if (!active) return;
        setRequests(res.data || []);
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
  }, [page]);

  return { requests, pagination, isLoading, error, reload: load };
}
