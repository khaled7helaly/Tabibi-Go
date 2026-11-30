import React, { Suspense } from "react";
import type { Metadata } from "next";
import { VerifyOtpForm } from "@/features/auth/components/VerifyOtpForm";
import { Spinner } from "@/components/ui/Spinner";

export const metadata: Metadata = {
  title: "Verify OTP"
};

export default function VerifyOtpPage() {
  return (
    <Suspense fallback={<div className="flex justify-center py-12"><Spinner /></div>}>
      <VerifyOtpForm />
    </Suspense>
  );
}
