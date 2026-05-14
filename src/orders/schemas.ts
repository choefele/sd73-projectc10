import { z } from "zod";

import { isObjectId } from "../shared/ids.js";

const objectIdString = z.string().refine(isObjectId, "must be a valid ObjectId");

export const orderInputSchema = z
  .object({
    userId: objectIdString,
    products: z
      .array(
        z
          .object({
            productId: objectIdString,
            quantity: z.number().int().min(1, "quantity must be at least 1"),
          })
          .strict(),
      )
      .min(1, "orders must contain at least one product"),
  })
  .strict();

export type OrderInput = z.infer<typeof orderInputSchema>;
