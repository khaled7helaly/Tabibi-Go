import React from "react";
import { AuthShell } from "@/components/layouts/AuthShell";

export default function AuthLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return <AuthShell>{children}</AuthShell>;
}
