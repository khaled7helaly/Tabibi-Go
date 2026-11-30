import { z } from "zod";

export const rateBookingSchema = z.object({
  stars: z
    .number()
    .int()
    .min(1, "Please select a rating between 1 and 5 stars.")
    .max(5),
  comment: z.string().trim().max(1000).optional()
});
