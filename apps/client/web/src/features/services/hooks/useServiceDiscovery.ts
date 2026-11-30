"use client";

import { useCallback, useEffect, useState } from "react";
import { useDebounce } from "@/hooks/useDebounce";
import { extractErrorMessage } from "@/lib/utils/errors";
import type {
  PaginationMeta,
  Profession,
  ServiceCategory,
  ServiceItem
} from "@/types";
import {
  publicServicesService,
  type DiscoverServicesQuery
} from "../services/services.service";

export function useServiceDiscovery(
  initialServices: ServiceItem[] = [],
  initialPagination: PaginationMeta | null = null,
  initialProfessions: Profession[] = []
) {
  const [services, setServices] = useState<ServiceItem[]>(initialServices);
  const [pagination, setPagination] = useState<PaginationMeta | null>(
    initialPagination
  );
  const [professions, setProfessions] =
    useState<Profession[]>(initialProfessions);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);

  const [search, setSearch] = useState("");
  const [professionId, setProfessionId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [governorate, setGovernorate] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [page, setPage] = useState(1);

  const [isLoading, setIsLoading] = useState(initialServices.length === 0);
  const [error, setError] = useState<string | null>(null);

  const debouncedSearch = useDebounce(search, 350);

  useEffect(() => {
    if (professions.length > 0) return;
    publicServicesService
      .listProfessions()
      .then((res) => setProfessions(res.data?.professions || []))
      .catch(() => {});
  }, [professions.length]);

  useEffect(() => {
    publicServicesService
      .listCategories(professionId || undefined)
      .then((res) => setCategories(res.data || []))
      .catch(() => setCategories([]));
  }, [professionId]);

  const buildQuery = useCallback(
    (): DiscoverServicesQuery => ({
      search: debouncedSearch || undefined,
      professionId: professionId || undefined,
      categoryId: categoryId || undefined,
      governorate: governorate || undefined,
      maxPrice: maxPrice || undefined,
      page,
      limit: 12
    }),
    [categoryId, debouncedSearch, governorate, maxPrice, page, professionId]
  );

  const fetchServices = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await publicServicesService.discover(buildQuery());
      setServices(res.data || []);
      setPagination(res.pagination || null);
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to load available services."));
    } finally {
      setIsLoading(false);
    }
  }, [buildQuery]);

  useEffect(() => {
    let active = true;
    publicServicesService
      .discover(buildQuery())
      .then((res) => {
        if (!active) return;
        setServices(res.data || []);
        setPagination(res.pagination || null);
        setError(null);
      })
      .catch((err) => {
        if (active) {
          setError(
            extractErrorMessage(err, "Unable to load available services.")
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [buildQuery]);

  const resetFilters = () => {
    setSearch("");
    setProfessionId("");
    setCategoryId("");
    setGovernorate("");
    setMaxPrice("");
    setPage(1);
  };

  return {
    services,
    pagination,
    professions,
    categories,
    filters: { search, professionId, categoryId, governorate, maxPrice, page },
    setSearch: (v: string) => {
      setSearch(v);
      setPage(1);
    },
    setProfessionId: (v: string) => {
      setProfessionId(v);
      setCategoryId("");
      setPage(1);
    },
    setCategoryId: (v: string) => {
      setCategoryId(v);
      setPage(1);
    },
    setGovernorate: (v: string) => {
      setGovernorate(v);
      setPage(1);
    },
    setMaxPrice: (v: string) => {
      setMaxPrice(v);
      setPage(1);
    },
    setPage,
    resetFilters,
    refresh: fetchServices,
    isLoading,
    error
  };
}
