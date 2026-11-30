"use client";

import React from "react";
import Link from "next/link";
import { Search, SlidersHorizontal, Stethoscope } from "lucide-react";
import { EGYPT_GOVERNORATES } from "@/constants/locations";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/shared/Pagination";
import type { PaginationMeta, Profession, ServiceItem } from "@/types";
import { useServiceDiscovery } from "../hooks/useServiceDiscovery";
import { ServiceCard } from "./ServiceCard";

export function ServiceDiscoveryView({
  initialServices,
  initialPagination,
  initialProfessions
}: {
  initialServices: ServiceItem[];
  initialPagination: PaginationMeta | null;
  initialProfessions: Profession[];
}) {
  const {
    services,
    pagination,
    professions,
    categories,
    filters,
    setSearch,
    setProfessionId,
    setCategoryId,
    setGovernorate,
    setMaxPrice,
    setPage,
    resetFilters,
    isLoading,
    error
  } = useServiceDiscovery(
    initialServices,
    initialPagination,
    initialProfessions
  );

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-400" />
            <Input
              aria-label="Search healthcare services"
              placeholder="Search services (e.g. wound care, physiotherapy)..."
              value={filters.search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>

          <Select
            aria-label="Filter by profession"
            value={filters.professionId}
            onChange={(e) => setProfessionId(e.target.value)}
          >
            <option value="">All Professions</option>
            {professions.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Filter by governorate"
            value={filters.governorate}
            onChange={(e) => setGovernorate(e.target.value)}
          >
            <option value="">All Governorates</option>
            {EGYPT_GOVERNORATES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </Select>

          <Input
            type="number"
            min={0}
            aria-label="Maximum price in EGP"
            placeholder="Max price (EGP)"
            value={filters.maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
            {categories.length > 0 ? (
              <Select
                aria-label="Filter by category"
                value={filters.categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="h-8 w-auto text-xs"
              >
                <option value="">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name}
                  </option>
                ))}
              </Select>
            ) : (
              <span className="text-xs text-slate-500">
                Showing verified published services
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={resetFilters}>
              Clear Filters
            </Button>
            <Link href="/patient/requests/new">
              <Button variant="outline" size="sm">
                Post Custom Care Request
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {error ? <Alert variant="danger">{error}</Alert> : null}

      {isLoading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} className="h-64 w-full rounded-2xl" />
          ))}
        </div>
      ) : services.length === 0 ? (
        <EmptyState
          icon={<Stethoscope className="h-6 w-6" />}
          title="No matching services found"
          description="Try adjusting your search filters, or post a custom home-care request so verified providers can send you offers."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="outline" onClick={resetFilters}>
                Reset Filters
              </Button>
              <Link href="/patient/requests/new">
                <Button>Request a Service</Button>
              </Link>
            </div>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => (
              <ServiceCard key={service._id} service={service} />
            ))}
          </div>
          <Pagination pagination={pagination} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
