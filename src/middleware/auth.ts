import { getAuth } from "@clerk/express";
import type { RequestHandler } from "express";

import { forbidden, unauthorized } from "../shared/errors.js";
import { UserModel } from "../users/model.js";

export type AuthenticatedUserContext = {
  clerkUserId: string;
  userId: string;
};

declare global {
  namespace Express {
    interface Request {
      authenticatedUser?: AuthenticatedUserContext;
    }
  }
}

const testClerkUserId = (value: string | string[] | undefined) => {
  if (process.env.NODE_ENV !== "test" || Array.isArray(value)) {
    return undefined;
  }

  return value;
};

export const requireAuthenticatedUser: RequestHandler = async (req, _res, next) => {
  try {
    const clerkUserId =
      process.env.NODE_ENV === "test"
        ? testClerkUserId(req.headers["x-test-clerk-user-id"])
        : getAuth(req).userId;
    if (!clerkUserId) {
      throw unauthorized();
    }

    const user = await UserModel.findOne({ clerkUserId }).lean().exec();
    if (!user) {
      throw forbidden();
    }

    req.authenticatedUser = {
      clerkUserId,
      userId: user._id.toString(),
    };
    next();
  } catch (error) {
    next(error);
  }
};

export const authenticatedUser = (req: Express.Request) => {
  if (!req.authenticatedUser) {
    throw unauthorized();
  }

  return req.authenticatedUser;
};
