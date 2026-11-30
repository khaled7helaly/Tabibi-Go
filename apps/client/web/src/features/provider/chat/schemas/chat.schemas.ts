import { z } from "zod";

export const providerChatMessageSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "Message cannot be empty.")
    .max(2000, "Message must be under 2000 characters.")
});
