import { z } from "zod";

export const userInputSchema = z
  .object({
    name: z.string().trim().min(1, "name is required"),
    email: z.string().trim().email("email must be valid"),
    clerkUserId: z.string().trim().min(1, "clerkUserId is required"),
  })
  .strict();

export type UserInput = z.infer<typeof userInputSchema>;
