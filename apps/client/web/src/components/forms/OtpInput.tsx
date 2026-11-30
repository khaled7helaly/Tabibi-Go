"use client";

import React from "react";
import { Input } from "@/components/ui/Input";

export function OtpInput({
  id = "otp-code",
  value,
  onChange,
  hasError = false,
  disabled = false
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  hasError?: boolean;
  disabled?: boolean;
}) {
  return (
    <Input
      id={id}
      inputMode="numeric"
      autoComplete="one-time-code"
      maxLength={6}
      placeholder="000000"
      value={value}
      disabled={disabled}
      hasError={hasError}
      onChange={(e) => {
        const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 6);
        onChange(digitsOnly);
      }}
      className="text-center font-mono text-lg tracking-[0.4em]"
    />
  );
}
