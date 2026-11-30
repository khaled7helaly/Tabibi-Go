"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Alert } from "@/components/ui/Alert";
import { FormField } from "@/components/forms/FormField";
import { OtpInput } from "@/components/forms/OtpInput";
import { useToast } from "@/hooks/useToast";
import { extractErrorMessage } from "@/lib/utils/errors";
import { authService } from "../services/auth.service";
import { verifyOtpSchema } from "../schemas/auth.schemas";

export function VerifyOtpForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const mode = searchParams.get("mode") === "reset" ? "reset" : "verify";
  const [email, setEmail] = useState(searchParams.get("email") || "");
  const [code, setCode] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; code?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const parsed = verifyOtpSchema.safeParse({ email, code });
    if (!parsed.success) {
      const nextErrors: { email?: string; code?: string } = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as "email" | "code";
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      if (mode === "reset") {
        const res = await authService.verifyPasswordReset(
          parsed.data.email,
          parsed.data.code
        );
        const token = res.data.resetToken;
        toast({
          variant: "success",
          title: "Code verified",
          description: "Choose a new password for your account."
        });
        router.push(`/reset-password?token=${encodeURIComponent(token)}`);
      } else {
        await authService.verifyEmail(parsed.data.email, parsed.data.code);
        toast({
          variant: "success",
          title: "Email verified",
          description: "You can now sign in to your account."
        });
        router.push(`/login?email=${encodeURIComponent(parsed.data.email)}`);
      }
    } catch (error) {
      setFormError(extractErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!email.trim()) {
      setFieldErrors({ email: "Please enter your email address first." });
      return;
    }
    setIsResending(true);
    setFormError(null);
    try {
      if (mode === "reset") {
        await authService.forgotPassword(email.trim());
      } else {
        await authService.sendVerificationOtp(email.trim());
      }
      toast({
        variant: "info",
        title: "OTP resent",
        description: "A fresh 6-digit code has been sent to your email."
      });
    } catch (error) {
      setFormError(extractErrorMessage(error));
    } finally {
      setIsResending(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">
          {mode === "reset" ? "Verify Password Reset OTP" : "Verify Your Email"}
        </CardTitle>
        <CardDescription>
          Enter the 6-digit verification code sent to your email address.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {formError ? <Alert variant="danger">{formError}</Alert> : null}

          <FormField id="otp-email" label="Email Address" required error={fieldErrors.email}>
            <Input
              id="otp-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              hasError={Boolean(fieldErrors.email)}
            />
          </FormField>

          <FormField id="otp-code" label="6-Digit OTP Code" required error={fieldErrors.code}>
            <OtpInput
              id="otp-code"
              value={code}
              onChange={setCode}
              hasError={Boolean(fieldErrors.code)}
            />
          </FormField>

          <Button type="submit" className="w-full" isLoading={isSubmitting}>
            Verify Code
          </Button>
        </form>

        <div className="mt-4 flex items-center justify-between text-xs">
          <button
            type="button"
            onClick={handleResend}
            disabled={isResending}
            className="font-semibold text-teal-700 hover:underline disabled:opacity-50 cursor-pointer"
          >
            {isResending ? "Sending..." : "Resend OTP"}
          </button>
          <Link href="/login" className="text-slate-500 hover:text-slate-800 hover:underline">
            Return to Sign In
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
