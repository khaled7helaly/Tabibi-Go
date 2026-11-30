"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { HeartPulse, Stethoscope } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Alert } from "@/components/ui/Alert";
import { FormField } from "@/components/forms/FormField";
import { PasswordInput } from "@/components/forms/PasswordInput";
import { useToast } from "@/hooks/useToast";
import { cn } from "@/lib/utils/cn";
import { extractErrorMessage } from "@/lib/utils/errors";
import { authService } from "../services/auth.service";
import { registerSchema } from "../schemas/auth.schemas";
import { useRedirectAuthenticatedUser } from "../hooks/useAuthRedirect";
import type { UserRole } from "@/types";

export function RegisterForm() {
  useRedirectAuthenticatedUser();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const initialRole: UserRole =
    searchParams.get("role") === "provider" ? "provider" : "patient";

  const [role, setRole] = useState<UserRole>(initialRole);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const parsed = registerSchema.safeParse({
      role,
      email,
      password,
      confirmPassword
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0]);
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      await authService.register({
        email: parsed.data.email,
        password: parsed.data.password,
        role: parsed.data.role
      });

      // Trigger email OTP dispatch immediately after account creation
      try {
        await authService.sendVerificationOtp(parsed.data.email);
      } catch {
        // User can request resend on verify-otp page
      }

      toast({
        variant: "success",
        title: "Account created",
        description: "Check your email for the 6-digit verification code."
      });

      router.push(
        `/verify-otp?mode=verify&email=${encodeURIComponent(parsed.data.email)}`
      );
    } catch (error) {
      setFormError(extractErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Create your Tabibi Go account</CardTitle>
        <CardDescription>
          Choose whether you are booking care or practicing as a provider
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {formError ? <Alert variant="danger">{formError}</Alert> : null}

          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-slate-800">
              Account Role <span className="text-rose-600">*</span>
            </span>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRole("patient")}
                className={cn(
                  "flex flex-col items-start gap-1 rounded-xl border p-3.5 text-left transition-all cursor-pointer",
                  role === "patient"
                    ? "border-teal-600 bg-teal-50/70 ring-2 ring-teal-100"
                    : "border-slate-200 bg-white hover:border-slate-300"
                )}
              >
                <HeartPulse
                  className={cn(
                    "h-5 w-5",
                    role === "patient" ? "text-teal-700" : "text-slate-400"
                  )}
                />
                <span className="text-sm font-semibold text-slate-900">Patient</span>
                <span className="text-xs text-slate-500">Request home care</span>
              </button>

              <button
                type="button"
                onClick={() => setRole("provider")}
                className={cn(
                  "flex flex-col items-start gap-1 rounded-xl border p-3.5 text-left transition-all cursor-pointer",
                  role === "provider"
                    ? "border-teal-600 bg-teal-50/70 ring-2 ring-teal-100"
                    : "border-slate-200 bg-white hover:border-slate-300"
                )}
              >
                <Stethoscope
                  className={cn(
                    "h-5 w-5",
                    role === "provider" ? "text-teal-700" : "text-slate-400"
                  )}
                />
                <span className="text-sm font-semibold text-slate-900">Provider</span>
                <span className="text-xs text-slate-500">Nurse / Physio</span>
              </button>
            </div>
            {fieldErrors.role ? (
              <p className="text-xs font-medium text-rose-600">{fieldErrors.role}</p>
            ) : null}
          </div>

          <FormField id="reg-email" label="Email Address" required error={fieldErrors.email}>
            <Input
              id="reg-email"
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              hasError={Boolean(fieldErrors.email)}
            />
          </FormField>

          <FormField
            id="reg-password"
            label="Password"
            required
            hint="Min 8 chars with uppercase, lowercase, and a number."
            error={fieldErrors.password}
          >
            <PasswordInput
              id="reg-password"
              autoComplete="new-password"
              placeholder="Create a strong password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              hasError={Boolean(fieldErrors.password)}
            />
          </FormField>

          <FormField
            id="reg-confirm"
            label="Confirm Password"
            required
            error={fieldErrors.confirmPassword}
          >
            <PasswordInput
              id="reg-confirm"
              autoComplete="new-password"
              placeholder="Repeat your password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              hasError={Boolean(fieldErrors.confirmPassword)}
            />
          </FormField>

          <Button type="submit" className="w-full" isLoading={isSubmitting}>
            Create {role === "provider" ? "Provider" : "Patient"} Account
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-600">
          Already registered?{" "}
          <Link href="/login" className="font-semibold text-teal-700 hover:underline">
            Sign in
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
