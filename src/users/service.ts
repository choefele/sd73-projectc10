import { conflict, notFound } from "../shared/errors.js";
import { ensureObjectId } from "../shared/ids.js";
import { OrderModel } from "../orders/model.js";
import { UserModel } from "./model.js";
import type { UserInput } from "./schemas.js";

export const listUsers = () => UserModel.find().lean().exec();

export const getUser = async (id: string) => {
  const user = await UserModel.findById(ensureObjectId(id)).lean().exec();
  if (!user) {
    throw notFound();
  }

  return user;
};

export const createUser = async (input: UserInput) => {
  const existing = await UserModel.exists({ email: input.email.toLowerCase() });
  if (existing) {
    throw conflict("User email already exists");
  }

  const existingClerkUser = await UserModel.exists({ clerkUserId: input.clerkUserId });
  if (existingClerkUser) {
    throw conflict("User Clerk id already exists");
  }

  const created = await UserModel.create({
    ...input,
    email: input.email.toLowerCase(),
  });

  return created.toObject();
};

export const updateUser = async (id: string, input: UserInput) => {
  const userId = ensureObjectId(id);
  const existing = await UserModel.findById(userId).exec();
  if (!existing) {
    throw notFound();
  }

  const emailOwner = await UserModel.findOne({ email: input.email.toLowerCase() }).lean().exec();
  if (emailOwner && emailOwner._id.toString() !== userId.toString()) {
    throw conflict("User email already exists");
  }

  const clerkUserOwner = await UserModel.findOne({ clerkUserId: input.clerkUserId }).lean().exec();
  if (clerkUserOwner && clerkUserOwner._id.toString() !== userId.toString()) {
    throw conflict("User Clerk id already exists");
  }

  existing.name = input.name;
  existing.email = input.email.toLowerCase();
  existing.clerkUserId = input.clerkUserId;
  await existing.save();

  return existing.toObject();
};

export const deleteUser = async (id: string) => {
  const userId = ensureObjectId(id);
  const user = await UserModel.findById(userId).exec();
  if (!user) {
    throw notFound();
  }

  const hasOrders = await OrderModel.exists({ userId });
  if (hasOrders) {
    throw conflict("User cannot be deleted while orders reference it");
  }

  await user.deleteOne();
};
