import React from "react";
import Link from "next/link";
import { Clock, MapPin, ArrowRight } from "lucide-react";
import { Card, CardContent, CardFooter } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { RatingStars } from "@/components/shared/RatingStars";
import { formatCurrency } from "@/lib/utils/format";
import type { Profession, PublicProviderSummary, ServiceItem } from "@/types";

export function ServiceCard({ service }: { service: ServiceItem }) {
  const provider =
    typeof service.providerId === "object" && service.providerId !== null
      ? (service.providerId as PublicProviderSummary)
      : null;

  const profession =
    typeof service.professionId === "object" && service.professionId !== null
      ? (service.professionId as Profession)
      : null;

  const areaSummary =
    service.serviceAreas && service.serviceAreas.length > 0
      ? service.serviceAreas
          .slice(0, 2)
          .map((a) => `${a.city}, ${a.governorate}`)
          .join(" • ")
      : "Egypt Home Visits";

  return (
    <Card className="flex flex-col justify-between transition-shadow hover:shadow-md">
      <CardContent className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            {profession ? (
              <Badge tone="info">{profession.name}</Badge>
            ) : null}
            <h3 className="text-base font-semibold text-slate-900 line-clamp-2">
              {service.title}
            </h3>
          </div>
          <span className="shrink-0 rounded-xl bg-teal-50 px-2.5 py-1 text-sm font-bold text-teal-800">
            {formatCurrency(service.price, service.currency || "EGP")}
          </span>
        </div>

        <p className="text-sm text-slate-600 line-clamp-3">
          {service.description}
        </p>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-teal-600" />
            {service.durationMinutes} mins
          </span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-teal-600" />
            <span className="truncate max-w-48">{areaSummary}</span>
          </span>
        </div>

        {provider ? (
          <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
            <Avatar src={provider.photoUrl} name={provider.fullName} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-slate-900">
                {provider.fullName}
              </p>
              <RatingStars
                rating={provider.ratingAvg || 0}
                count={provider.ratingCount || 0}
              />
            </div>
          </div>
        ) : null}
      </CardContent>

      <CardFooter className="bg-slate-50/50">
        {provider && (provider._id || provider.id) ? (
          <Link
            href={`/providers/${provider._id || provider.id}`}
            className="text-xs font-medium text-slate-600 hover:text-teal-700 hover:underline"
          >
            Provider Profile
          </Link>
        ) : (
          <span />
        )}
        <Link
          href={`/services/${service._id}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800"
        >
          View Details
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </CardFooter>
    </Card>
  );
}
