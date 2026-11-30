"use client";

import { useEffect, useState } from "react";
import { extractErrorMessage } from "@/lib/utils/errors";
import {
  publicProvidersService,
  type PublicProviderResponse
} from "../services/publicProviders.service";

export function usePublicProvider(
  providerId: string,
  initialData: PublicProviderResponse | null = null
) {
  const [data, setData] = useState<PublicProviderResponse | null>(initialData);
  const [isLoading, setIsLoading] = useState(!initialData);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialData) return;
    let active = true;
    publicProvidersService
      .getPublicProfile(providerId)
      .then((res) => {
        if (active) {
          setData(res.data);
          setError(null);
        }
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
  }, [initialData, providerId]);

  return { data, isLoading, error };
}
