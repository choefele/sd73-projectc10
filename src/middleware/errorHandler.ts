import type { ErrorRequestHandler } from "express";
import { Error as MongooseError } from "mongoose";

import { HttpError } from "../shared/errors.js";

const isMongoDuplicateKeyError = (error: unknown) =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  (error as { code: unknown }).code === 11000;

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof HttpError) {
    res.status(error.status).json({ error: error.message });
    return;
  }

  if (error instanceof MongooseError.ValidationError) {
    res.status(400).json({ error: error.message });
    return;
  }

  if (isMongoDuplicateKeyError(error)) {
    res.status(409).json({ error: "Duplicate value" });
    return;
  }

  res.status(500).json({ error: "Internal server error" });
};
