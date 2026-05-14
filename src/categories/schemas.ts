import { z } from "zod";

export const categoryInputSchema = z
  .object({
    name: z.string().trim().min(1, "name is required"),
  })
  .strict();

export type CategoryInput = z.infer<typeof categoryInputSchema>;
