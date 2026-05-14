import { Types } from "mongoose";

type MongoLike = {
  _id?: unknown;
  __v?: unknown;
  [key: string]: unknown;
};

const toId = (value: unknown) => {
  if (value && typeof value === "object" && "toString" in value) {
    return String(value);
  }

  return value;
};

export const serialize = <T>(value: T): unknown => {
  if (Array.isArray(value)) {
    return value.map((item) => serialize(item));
  }

  if (value instanceof Types.ObjectId) {
    return value.toString();
  }

  if (value instanceof Date) {
    return value;
  }

  if (!value || typeof value !== "object") {
    return value;
  }

  const input = value as MongoLike;
  const output: Record<string, unknown> = {};

  if (input._id !== undefined) {
    output.id = toId(input._id);
  }

  for (const [key, fieldValue] of Object.entries(input)) {
    if (key === "_id" || key === "__v" || key === "password") {
      continue;
    }

    if (fieldValue && typeof fieldValue === "object" && "_id" in fieldValue) {
      output[key] = serialize(fieldValue);
    } else {
      output[key] = serialize(fieldValue);
    }
  }

  return output;
};
