"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { getDashboardPathForRole } from "@/lib/auth/session";
import { Spinner } from "@/components/ui/Spinner";
import type { UserRole } from "@/types";

export function RoleGuard({
  allowedRole,
  children
}: {
  allowedRole: UserRole;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { user, status } = useAuth();

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login");
      return;
    }
    if (status === "authenticated" && user && user.role !== allowedRole) {
      router.replace(getDashboardPathForRole(user.role));
    }
  }, [allowedRole, router, status, user]);

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <Spinner className="h-8 w-8" />
          <p className="text-sm text-slate-600">Verifying your session...</p>
        </div>
      </div>
    );
  }

  if (status !== "authenticated" || !user || user.role !== allowedRole) {
    return null;
  }

  return <>{children}</>;
}
