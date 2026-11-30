import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .min(1, "Email is required.")
  .email("Please enter a valid email address.")
  .transform((v) => v.toLowerCase());

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .regex(/[a-z]/, "Password must include at least one lowercase letter.")
  .regex(/[A-Z]/, "Password must include at least one uppercase letter.")
  .regex(/[0-9]/, "Password must include at least one number.");

export const otpCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "Verification code must be exactly 6 digits.");

export const addressSchema = z.object({
  governorate: z.string().trim().min(1, "Governorate is required."),
  city: z.string().trim().min(1, "City is required."),
  street: z.string().trim().min(1, "Street address is required."),
  buildingNumber: z.string().trim().optional(),
  apartmentNumber: z.string().trim().optional(),
  locationNotes: z.string().trim().optional()
});

export function isAtLeastTwoHoursFromNow(isoOrLocal: string): boolean {
  const parsed = new Date(isoOrLocal);
  if (Number.isNaN(parsed.getTime())) return false;
  const twoHoursMs = 2 * 60 * 60 * 1000;
  return parsed.getTime() >= Date.now() + twoHoursMs - 60_000;
}
