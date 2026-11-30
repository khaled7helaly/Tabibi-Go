import { z } from "zod";
import { isAtLeastTwoHoursFromNow } from "@/lib/validations/common";

export const sendOfferSchema = z.object({
  price: z.coerce
    .number({ error: "Enter a valid price in EGP." })
    .positive("Offer price must be greater than 0 EGP."),
  availableAt: z
    .string()
    .min(1, "Proposed date & time is required.")
    .refine(
      isAtLeastTwoHoursFromNow,
      "Proposed visit time must be at least 2 hours from now."
    ),
  durationMinutes: z.coerce
    .number({ error: "Select a valid duration." })
    .int()
    .min(15, "Duration must be at least 15 minutes."),
  message: z.string().trim().max(1000).optional()
});
