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
    let active = true;
    patientRequestsService
      .getRequestDetail(requestId)
      .then((res) => {
        if (!active) return;
        setDetail(res.data);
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
  }, [requestId]);

  return { detail, isLoading, error, reload: load };
}
