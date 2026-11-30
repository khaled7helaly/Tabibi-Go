"use client";

import { useCallback, useEffect, useState } from "react";
import { extractErrorMessage } from "@/lib/utils/errors";
import type { PatientRequestDetailData } from "../types";
import { patientRequestsService } from "../services/patientRequests.service";

export function usePatientRequestDetail(requestId: string) {
  const [detail, setDetail] = useState<PatientRequestDetailData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await patientRequestsService.getRequestDetail(requestId);
      setDetail(res.data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [requestId]);

  useEffect(() => {
    void load();
  }, [load]);

  return { detail, isLoading, error, reload: load };
}
