import { asyncHandler } from "../shared/asyncHandler.js";
import { serialize } from "../shared/serialize.js";
import { authenticatedUser } from "../middleware/auth.js";
import * as orders from "./service.js";

export const listOrders = asyncHandler(async (req, res) => {
  const { userId } = authenticatedUser(req);
  res.json(serialize(await orders.listOrders(userId)));
});

export const createOrder = asyncHandler(async (req, res) => {
  const { userId } = authenticatedUser(req);
  res.status(201).json(serialize(await orders.createOrder(userId, req.body)));
});

export const getOrder = asyncHandler(async (req, res) => {
  const { userId } = authenticatedUser(req);
  res.json(serialize(await orders.getOrder(userId, String(req.params.id))));
});

export const updateOrder = asyncHandler(async (req, res) => {
  const { userId } = authenticatedUser(req);
  res.json(serialize(await orders.updateOrder(userId, String(req.params.id), req.body)));
});

export const deleteOrder = asyncHandler(async (req, res) => {
  const { userId } = authenticatedUser(req);
  await orders.deleteOrder(userId, String(req.params.id));
  res.status(204).end();
});
