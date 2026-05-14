import { serialize } from "../shared/serialize.js";
import { asyncHandler } from "../shared/asyncHandler.js";
import * as users from "./service.js";

export const listUsers = asyncHandler(async (_req, res) => {
  res.json(serialize(await users.listUsers()));
});

export const createUser = asyncHandler(async (req, res) => {
  res.status(201).json(serialize(await users.createUser(req.body)));
});

export const getUser = asyncHandler(async (req, res) => {
  res.json(serialize(await users.getUser(String(req.params.id))));
});

export const updateUser = asyncHandler(async (req, res) => {
  res.json(serialize(await users.updateUser(String(req.params.id), req.body)));
});

export const deleteUser = asyncHandler(async (req, res) => {
  await users.deleteUser(String(req.params.id));
  res.status(204).end();
});
