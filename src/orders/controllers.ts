import { asyncHandler } from "../shared/asyncHandler.js";
import { serialize } from "../shared/serialize.js";
import * as orders from "./service.js";

export const listOrders = asyncHandler(async (_req, res) => {
  res.json(serialize(await orders.listOrders()));
});

export const createOrder = asyncHandler(async (req, res) => {
  res.status(201).json(serialize(await orders.createOrder(req.body)));
});

export const getOrder = asyncHandler(async (req, res) => {
  res.json(serialize(await orders.getOrder(String(req.params.id))));
});

export const updateOrder = asyncHandler(async (req, res) => {
  res.json(serialize(await orders.updateOrder(String(req.params.id), req.body)));
});

export const deleteOrder = asyncHandler(async (req, res) => {
  await orders.deleteOrder(String(req.params.id));
  res.status(204).end();
});
