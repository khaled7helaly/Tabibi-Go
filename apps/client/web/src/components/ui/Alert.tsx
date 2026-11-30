import React from "react";
import { AlertCircle, CheckCircle2, Info, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "info" | "success" | "warning" | "danger";
  title?: string;
}

const STYLES: Record<NonNullable<AlertProps["variant"]>, string> = {
  info: "border-teal-200 bg-teal-50/80 text-teal-950",
  success: "border-emerald-200 bg-emerald-50/80 text-emerald-950",
  warning: "border-amber-200 bg-amber-50/80 text-amber-950",
  danger: "border-rose-200 bg-rose-50/80 text-rose-950"
};

const ICONS: Record<NonNullable<AlertProps["variant"]>, React.ReactNode> = {
  info: <Info className="h-5 w-5 text-teal-700 shrink-0" />,
  success: <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0" />,
  warning: <AlertTriangle className="h-5 w-5 text-amber-700 shrink-0" />,
  danger: <AlertCircle className="h-5 w-5 text-rose-700 shrink-0" />
};

export function Alert({
  variant = "info",
  title,
  children,
  className,
  ...props
}: AlertProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex items-start gap-3 rounded-xl border p-4 text-sm",
        STYLES[variant],
        className
      )}
      {...props}
    >
      {ICONS[variant]}
      <div className="min-w-0 flex-1 space-y-1">
        {title ? <p className="font-semibold">{title}</p> : null}
        <div className="text-sm leading-relaxed opacity-95">{children}</div>
      </div>
    </div>
  );
}
