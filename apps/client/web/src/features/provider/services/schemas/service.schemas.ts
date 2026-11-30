import { z } from "zod";

export const editProviderServiceSchema = z.object({
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters."),
  price: z.coerce
    .number({ error: "Enter a valid price in EGP." })
    .positive("Price must be greater than 0 EGP."),
  durationMinutes: z.coerce
    .number({ error: "Select a valid duration." })
    .int()
    .min(15)
});
