import { asyncHandler } from "../shared/asyncHandler.js";
import { serialize } from "../shared/serialize.js";
import * as categories from "./service.js";

export const listCategories = asyncHandler(async (_req, res) => {
  res.json(serialize(await categories.listCategories()));
});

export const createCategory = asyncHandler(async (req, res) => {
  res.status(201).json(serialize(await categories.createCategory(req.body)));
});

export const getCategory = asyncHandler(async (req, res) => {
  res.json(serialize(await categories.getCategory(String(req.params.id))));
});

export const updateCategory = asyncHandler(async (req, res) => {
  res.json(serialize(await categories.updateCategory(String(req.params.id), req.body)));
});

export const deleteCategory = asyncHandler(async (req, res) => {
  await categories.deleteCategory(String(req.params.id));
  res.status(204).end();
});
