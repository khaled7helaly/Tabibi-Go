"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Alert } from "@/components/ui/Alert";
import { FormField } from "@/components/forms/FormField";
import { PasswordInput } from "@/components/forms/PasswordInput";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { getDashboardPathForRole } from "@/lib/auth/session";
import { extractErrorMessage, ApiClientError } from "@/lib/utils/errors";
import { authService } from "../services/auth.service";
import { loginSchema } from "../schemas/auth.schemas";
import { useRedirectAuthenticatedUser } from "../hooks/useAuthRedirect";

export function LoginForm() {
  useRedirectAuthenticatedUser();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setSession } = useAuth();
  const { toast } = useToast();

  const [email, setEmail] = useState(searchParams.get("email") || "");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setNeedsVerification(false);

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const nextErrors: { email?: string; password?: string } = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as "email" | "password";
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const response = await authService.login(parsed.data);
      const { user, tokens } = response.data;
      setSession(user, tokens);
      toast({
        variant: "success",
        title: "Welcome back",
        description: `Signed in as ${user.role}.`
      });
      router.replace(getDashboardPathForRole(user.role));
    } catch (error) {
      const message = extractErrorMessage(error);
      setFormError(message);
      if (
        error instanceof ApiClientError &&
        error.status === 403 &&
        message.toLowerCase().includes("verify your email")
      ) {
        setNeedsVerification(true);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Sign in to Tabibi Go</CardTitle>
        <CardDescription>
          Access your Patient or Healthcare Provider portal
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {formError ? (
            <Alert variant="danger">
              <p>{formError}</p>
              {needsVerification ? (
                <Link
                  href={`/verify-otp?mode=verify&email=${encodeURIComponent(email.trim())}`}
                  className="mt-1.5 inline-block font-semibold underline"
                >
                  Verify your email with OTP &rarr;
                </Link>
              ) : null}
            </Alert>
          ) : null}

          <FormField id="login-email" label="Email Address" required error={fieldErrors.email}>
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              hasError={Boolean(fieldErrors.email)}
            />
          </FormField>

          <FormField id="login-password" label="Password" required error={fieldErrors.password}>
            <PasswordInput
              id="login-password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              hasError={Boolean(fieldErrors.password)}
            />
          </FormField>

          <div className="flex items-center justify-end">
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-teal-700 hover:text-teal-800 hover:underline"
            >
              Forgot your password?
            </Link>
          </div>

          <Button type="submit" className="w-full" isLoading={isSubmitting}>
            Sign In
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-600">
          Don&apos;t have an account?{" "}
          <Link href="/register" className="font-semibold text-teal-700 hover:underline">
            Create an account
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
