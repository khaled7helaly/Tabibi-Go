import { z } from "zod";

export const patientProfileSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters."),
  dateOfBirth: z
    .string()
    .optional()
    .refine((val) => {
      if (!val) return true;
      const dob = new Date(val);
      if (Number.isNaN(dob.getTime())) return false;
      const now = new Date();
      let age = now.getFullYear() - dob.getFullYear();
      const m = now.getMonth() - dob.getMonth();
      if (m < 0 || (m === 0 && now.getDate() < dob.getDate())) age--;
      return age >= 16;
    }, "Patient must be at least 16 years old."),
  gender: z.enum(["male", "female"]).optional(),
  governorate: z.string().trim().optional(),
  city: z.string().trim().optional(),
  address: z.string().trim().optional(),
  conditionsText: z.string().optional(),
  allergiesText: z.string().optional(),
  healthNotes: z.string().optional()
});
