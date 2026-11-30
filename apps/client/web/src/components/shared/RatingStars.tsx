import React from "react";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export function RatingStars({
  rating = 0,
  count,
  size = "sm",
  interactive = false,
  onSelect
}: {
  rating?: number;
  count?: number;
  size?: "sm" | "md";
  interactive?: boolean;
  onSelect?: (stars: number) => void;
}) {
  const iconSize = size === "sm" ? "h-4 w-4" : "h-5 w-5";

  return (
    <div className="inline-flex items-center gap-1.5">
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((value) => {
          const filled = value <= Math.round(rating);
          if (interactive && onSelect) {
            return (
              <button
                key={value}
                type="button"
                onClick={() => onSelect(value)}
                aria-label={`Rate ${value} star${value > 1 ? "s" : ""}`}
                className="rounded p-0.5 transition-transform hover:scale-110 cursor-pointer"
              >
                <Star
                  className={cn(
                    iconSize,
                    value <= rating
                      ? "fill-amber-400 text-amber-400"
                      : "text-slate-300"
                  )}
                />
              </button>
            );
          }
          return (
            <Star
              key={value}
              className={cn(
                iconSize,
                filled ? "fill-amber-400 text-amber-400" : "text-slate-300"
              )}
            />
          );
        })}
      </div>
      {count !== undefined ? (
        <span className="text-xs font-medium text-slate-600">
          {rating > 0 ? rating.toFixed(1) : "New"} ({count})
        </span>
      ) : null}
    </div>
  );
}
