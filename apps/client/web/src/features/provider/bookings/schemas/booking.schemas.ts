import { z } from "zod";
import { isAtLeastTwoHoursFromNow } from "@/lib/validations/common";

export const proposeTimeSchema = z.object({
  scheduledAt: z
    .string()
    .min(1, "Proposed date & time is required.")
    .refine(
      isAtLeastTwoHoursFromNow,
      "Proposed time must be at least 2 hours from now."
    )
});
