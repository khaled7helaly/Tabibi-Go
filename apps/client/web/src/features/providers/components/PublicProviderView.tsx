import React from "react";
import Link from "next/link";
import { ShieldCheck, MapPin, BriefcaseMedical, ArrowLeft } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { EmptyState } from "@/components/ui/EmptyState";
import { RatingStars } from "@/components/shared/RatingStars";
import { ServiceCard } from "@/features/services/components/ServiceCard";
import type { PublicProviderResponse } from "../services/publicProviders.service";

export function PublicProviderView({ data }: { data: PublicProviderResponse }) {
  const { provider, services } = data;

  return (
    <div className="space-y-8">
      <Link
        href="/services"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Browse All Services
      </Link>

      <Card>
        <CardContent className="flex flex-col gap-6 sm:flex-row sm:items-start">
          <Avatar src={provider.photoUrl} name={provider.fullName} size="xl" />
          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold text-slate-900">
                {provider.fullName}
              </h1>
              <Badge tone="success">
                <ShieldCheck className="h-3.5 w-3.5" />
                Verified Healthcare Provider
              </Badge>
              {provider.profession ? (
                <Badge tone="info">{provider.profession.name}</Badge>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600">
              <RatingStars
                rating={provider.ratingAvg || 0}
                count={provider.ratingCount || 0}
                size="md"
              />
              {provider.yearsOfExperience !== undefined ? (
                <span>{provider.yearsOfExperience} years experience</span>
              ) : null}
            </div>

            {provider.bio ? (
              <p className="max-w-3xl text-sm leading-relaxed text-slate-700">
                {provider.bio}
              </p>
            ) : (
              <p className="text-sm text-slate-500">
                Licensed Tabibi Go healthcare specialist verified for home visits.
              </p>
            )}

            {provider.serviceArea && provider.serviceArea.length > 0 ? (
              <div className="flex flex-wrap gap-2 pt-1">
                {provider.serviceArea.map((area, idx) => (
                  <span
                    key={`${area.governorate}-${area.city}-${idx}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700"
                  >
                    <MapPin className="h-3.5 w-3.5 text-teal-600" />
                    {area.city}, {area.governorate}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BriefcaseMedical className="h-5 w-5 text-teal-700" />
            Published Home-Care Services ({services.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {services.length === 0 ? (
            <EmptyState
              title="No published services currently listed"
              description="You can still create a service request in your patient portal and invite qualified providers."
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {services.map((service) => (
                <ServiceCard
                  key={service._id}
                  service={{ ...service, providerId: provider }}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
