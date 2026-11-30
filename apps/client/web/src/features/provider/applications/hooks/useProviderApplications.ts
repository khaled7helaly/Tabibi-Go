"use client";

import { useCallback, useEffect, useState } from "react";
import { extractErrorMessage } from "@/lib/utils/errors";
import type { OfferItem, PaginationMeta, PatientRequestItem } from "@/types";
import { providerApplicationsService } from "../services/providerApplications.service";

export function useProviderApplications(
  activeTab: "requests" | "offers",
  page: number
) {
  const [requests, setRequests] = useState<PatientRequestItem[]>([]);
  const [offers, setOffers] = useState<OfferItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      if (activeTab === "requests") {
        const res = await providerApplicationsService.listOpenRequests(page, 12);
        setRequests(res.data || []);
        setPagination(res.pagination || null);
      } else {
        const res = await providerApplicationsService.listOwnOffers(page, 12);
        setOffers(res.data || []);
        setPagination(res.pagination || null);
      }
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [activeTab, page]);

  useEffect(() => {
    void load();
  }, [load]);

  return { requests, offers, pagination, isLoading, error, reload: load };
}
