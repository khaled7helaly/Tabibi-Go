"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Alert } from "@/components/ui/Alert";
import { FormField } from "@/components/forms/FormField";
import { useToast } from "@/hooks/useToast";
import { extractErrorMessage } from "@/lib/utils/errors";
import { authService } from "../services/auth.service";
import { forgotPasswordSchema } from "../schemas/auth.schemas";

export function ForgotPasswordForm() {
  const router = useRouter();
  const { toast } = useToast();

  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setEmailError(parsed.error.issues[0]?.message);
      return;
    }

    setEmailError(undefined);
    setIsSubmitting(true);

    try {
      await authService.forgotPassword(parsed.data.email);
      toast({
        variant: "success",
        title: "Reset code sent",
        description: "Check your email inbox for the 6-digit recovery OTP."
      });
      router.push(
        `/verify-otp?mode=reset&email=${encodeURIComponent(parsed.data.email)}`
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
        <CardTitle className="text-xl">Recover your password</CardTitle>
        <CardDescription>
          Enter your registered email to receive a 6-digit reset OTP.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {formError ? <Alert variant="danger">{formError}</Alert> : null}

          <FormField id="forgot-email" label="Email Address" required error={emailError}>
            <Input
              id="forgot-email"
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              hasError={Boolean(emailError)}
            />
          </FormField>

          <Button type="submit" className="w-full" isLoading={isSubmitting}>
            Send Reset Code
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-600">
          Remembered your password?{" "}
          <Link href="/login" className="font-semibold text-teal-700 hover:underline">
            Back to Sign In
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
