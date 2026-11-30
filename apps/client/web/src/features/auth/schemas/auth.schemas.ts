import { z } from "zod";
import {
  emailSchema,
  otpCodeSchema,
  passwordSchema
} from "@/lib/validations/common";

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required.")
});

export const registerSchema = z
  .object({
    role: z.enum(["patient", "provider"], {
      error: "Please choose Patient or Healthcare Provider."
    }),
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Please confirm your password.")
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match."
  });

export const forgotPasswordSchema = z.object({
  email: emailSchema
});

export const verifyOtpSchema = z.object({
  email: emailSchema,
  code: otpCodeSchema
});

export const resetPasswordSchema = z
  .object({
    resetToken: z
      .string()
      .trim()
      .regex(/^[a-fA-F0-9]{64}$/, "Reset token is missing or invalid."),
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, "Please confirm your new password.")
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match."
  });
