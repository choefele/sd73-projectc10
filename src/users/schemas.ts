import { z } from "zod";

export const userInputSchema = z
  .object({
    name: z.string().trim().min(1, "name is required"),
    email: z.string().trim().email("email must be valid"),
    password: z.string().min(1, "password is required"),
  })
  .strict();

export type UserInput = z.infer<typeof userInputSchema>;
