"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { getDashboardPathForRole } from "@/lib/auth/session";

export function useRedirectAuthenticatedUser() {
  const router = useRouter();
  const { user, status } = useAuth();

  useEffect(() => {
    if (status === "authenticated" && user) {
      router.replace(getDashboardPathForRole(user.role));
    }
  }, [router, status, user]);
}
