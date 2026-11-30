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
import { useToast } from "@/hooks/useToast";
import { extractErrorMessage } from "@/lib/utils/errors";
import { authService } from "../services/auth.service";
import { resetPasswordSchema } from "../schemas/auth.schemas";

export function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const [resetToken, setResetToken] = useState(searchParams.get("token") || "");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const parsed = resetPasswordSchema.safeParse({
      resetToken,
      newPassword,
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
      await authService.resetPassword(parsed.data.resetToken, parsed.data.newPassword);
      toast({
        variant: "success",
        title: "Password updated",
        description: "You can now sign in with your new password."
      });
      router.replace("/login");
    } catch (error) {
      setFormError(extractErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Set New Password</CardTitle>
        <CardDescription>
          Choose a strong password to complete your recovery.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {formError ? <Alert variant="danger">{formError}</Alert> : null}

          {!searchParams.get("token") ? (
            <FormField
              id="reset-token"
              label="Reset Token"
              required
              error={fieldErrors.resetToken}
            >
              <Input
                id="reset-token"
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
                placeholder="Paste your 64-character reset token"
                hasError={Boolean(fieldErrors.resetToken)}
              />
            </FormField>
          ) : null}

          <FormField
            id="new-password"
            label="New Password"
            required
            hint="Min 8 chars with uppercase, lowercase, and a number."
            error={fieldErrors.newPassword}
          >
            <PasswordInput
              id="new-password"
              autoComplete="new-password"
              placeholder="Create new password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              hasError={Boolean(fieldErrors.newPassword)}
            />
          </FormField>

          <FormField
            id="confirm-new-password"
            label="Confirm New Password"
            required
            error={fieldErrors.confirmPassword}
          >
            <PasswordInput
              id="confirm-new-password"
              autoComplete="new-password"
              placeholder="Repeat new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              hasError={Boolean(fieldErrors.confirmPassword)}
            />
          </FormField>

          <Button type="submit" className="w-full" isLoading={isSubmitting}>
            Reset Password
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-600">
          <Link href="/login" className="font-semibold text-teal-700 hover:underline">
            Return to Sign In
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
