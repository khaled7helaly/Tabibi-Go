import { z } from "zod";
import { addressSchema, isAtLeastTwoHoursFromNow } from "@/lib/validations/common";

export const createPatientRequestSchema = z
  .object({
    catalogId: z.string().trim().min(1, "Please select a service type."),
    description: z
      .string()
      .trim()
      .min(10, "Please describe the care needed (at least 10 characters)."),
    address: addressSchema,
    preferredFrom: z
      .string()
      .min(1, "Preferred date & time is required.")
      .refine(
        isAtLeastTwoHoursFromNow,
        "Preferred visit start time must be at least 2 hours from now."
      ),
    preferredTo: z.string().optional(),
    budget: z
      .union([z.string(), z.number()])
      .optional()
      .transform((val) => {
        if (val === undefined || val === "") return null;
        const num = Number(val);
        return Number.isNaN(num) ? null : num;
      })
      .refine((val) => val === null || val > 0, {
        message: "Budget must be greater than 0 EGP."
      })
  })
  .refine(
    (data) => {
      if (!data.preferredTo) return true;
      return new Date(data.preferredTo) > new Date(data.preferredFrom);
    },
    {
      path: ["preferredTo"],
      message: "Window end time must be after the start time."
    }
  );
