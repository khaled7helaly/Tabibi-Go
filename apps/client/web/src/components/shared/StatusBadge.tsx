import React from "react";
import { Badge } from "@/components/ui/Badge";
import { getStatusMeta } from "@/constants/statuses";

export function StatusBadge({
  status,
  className
}: {
  status?: string | null;
  className?: string;
}) {
  const meta = getStatusMeta(status);
  return (
    <Badge tone={meta.tone} className={className}>
      {meta.label}
    </Badge>
  );
}
