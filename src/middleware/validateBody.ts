import type { RequestHandler } from "express";
import type { ZodSchema } from "zod";
import { ZodError } from "zod";

import { badRequest } from "../shared/errors.js";

export const validateBody =
  <T>(schema: ZodSchema<T>): RequestHandler =>
  (req, _res, next) => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        next(badRequest(error.issues.map((issue) => issue.message).join("; ")));
        return;
      }

      next(error);
    }
  };
