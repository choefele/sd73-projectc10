import { Types } from "mongoose";

import { notFound } from "./errors.js";

export const ensureObjectId = (id: string) => {
  if (!Types.ObjectId.isValid(id)) {
    throw notFound();
  }

  return new Types.ObjectId(id);
};

export const isObjectId = (id: string) => Types.ObjectId.isValid(id);
