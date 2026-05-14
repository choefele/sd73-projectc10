import { asyncHandler } from "../shared/asyncHandler.js";
import { serialize } from "../shared/serialize.js";
import * as products from "./service.js";

export const listProducts = asyncHandler(async (req, res) => {
  const categoryId = typeof req.query.categoryId === "string" ? req.query.categoryId : undefined;
  res.json(serialize(await products.listProducts(categoryId)));
});

export const createProduct = asyncHandler(async (req, res) => {
  res.status(201).json(serialize(await products.createProduct(req.body)));
});

export const getProduct = asyncHandler(async (req, res) => {
  res.json(serialize(await products.getProduct(String(req.params.id))));
});

export const updateProduct = asyncHandler(async (req, res) => {
  res.json(serialize(await products.updateProduct(String(req.params.id), req.body)));
});

export const deleteProduct = asyncHandler(async (req, res) => {
  await products.deleteProduct(String(req.params.id));
  res.status(204).end();
});
