import { z } from "zod";

import { isObjectId } from "../shared/ids.js";

const objectIdString = z.string().refine(isObjectId, "must be a valid ObjectId");

export const productInputSchema = z
  .object({
    name: z.string().trim().min(1, "name is required"),
    description: z.string().trim().min(1, "description is required"),
    price: z.number().min(0, "price must be greater than or equal to 0"),
    categoryIds: z.array(objectIdString).optional().default([]),
  })
  .strict();

export type ProductInput = z.infer<typeof productInputSchema>;
