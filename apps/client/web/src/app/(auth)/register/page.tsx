import React, { Suspense } from "react";
import type { Metadata } from "next";
import { RegisterForm } from "@/features/auth/components/RegisterForm";
import { Spinner } from "@/components/ui/Spinner";

export const metadata: Metadata = {
  title: "Create Account"
};

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="flex justify-center py-12"><Spinner /></div>}>
      <RegisterForm />
    </Suspense>
  );
}
