import React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export function Spinner({
  className,
  label = "Loading..."
}: {
  className?: string;
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-label={label}
      className={cn("inline-flex items-center gap-2 text-slate-600", className)}
    >
      <Loader2 className="h-5 w-5 animate-spin text-teal-700" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </div>
  );
}
