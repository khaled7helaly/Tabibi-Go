import React from "react";
import { cn } from "@/lib/utils/cn";
import { getInitials } from "@/lib/utils/format";
import { resolveApiAssetUrl } from "@/config/env";

export function Avatar({
  src,
  name,
  size = "md",
  className
}: {
  src?: string | null;
  name?: string | null;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}) {
  const sizeClasses = {
    sm: "h-8 w-8 text-xs",
    md: "h-10 w-10 text-sm",
    lg: "h-14 w-14 text-base",
    xl: "h-20 w-20 text-xl"
  }[size];

  const resolved = resolveApiAssetUrl(src);

  if (resolved) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={resolved}
        alt={name || "Profile avatar"}
        className={cn(
          "rounded-full border border-slate-200 object-cover shrink-0 bg-slate-100",
          sizeClasses,
          className
        )}
      />
    );
  }

  return (
    <div
      aria-label={name || "Avatar"}
      className={cn(
        "flex items-center justify-center rounded-full bg-teal-100 font-semibold text-teal-800 shrink-0",
        sizeClasses,
        className
      )}
    >
      {getInitials(name)}
    </div>
  );
}
