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
    void load();
  }, [load]);

  return { requests, pagination, isLoading, error, reload: load };
}
