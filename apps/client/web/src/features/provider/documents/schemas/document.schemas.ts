import { z } from "zod";

export const providerApplicationDraftSchema = z.object({
  licenseNumber: z
    .string()
    .trim()
    .min(3, "Enter a valid MOHP practice license number."),
  licenseExpiry: z
    .string()
    .min(1, "License expiry date is required.")
    .refine(
      (val) => new Date(val) > new Date(),
      "License expiry date must be in the future."
    )
});
