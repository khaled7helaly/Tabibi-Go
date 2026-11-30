import { z } from "zod";

export const availabilitySlotSchema = z
  .object({
    day: z.enum([
      "saturday",
      "sunday",
      "monday",
      "tuesday",
      "wednesday",
      "thursday",
      "friday"
    ]),
    startTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM format."),
    endTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM format.")
  })
  .refine((slot) => slot.endTime > slot.startTime, {
    path: ["endTime"],
    message: "End time must be after start time."
  });

export const scheduleSchema = z.array(availabilitySlotSchema);
