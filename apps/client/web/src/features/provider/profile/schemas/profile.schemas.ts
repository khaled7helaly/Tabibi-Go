import { z } from "zod";

export const providerProfileSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters."),
  professionId: z.string().trim().min(1, "Please select your profession."),
  yearsOfExperience: z.coerce
    .number({ error: "Enter valid years of experience." })
    .min(0, "Years of experience cannot be negative.")
    .max(70),
  bio: z.string().trim().max(2000).optional()
});
