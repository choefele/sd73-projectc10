import { Types } from "mongoose";

import { CategoryModel } from "../categories/model.js";
import { OrderModel } from "../orders/model.js";
import { badRequest, conflict, notFound } from "../shared/errors.js";
import { ensureObjectId } from "../shared/ids.js";
import { ProductModel } from "./model.js";
import type { ProductInput } from "./schemas.js";

type ProductRecord = Record<string, unknown> & {
  categoryIds?: unknown[];
};

const productWithCategories = () => ProductModel.find().populate("categoryIds").lean();

const shapeProduct = (product: ProductRecord) => {
  const { categoryIds, ...rest } = product;
  return { ...rest, categories: categoryIds ?? [] };
};

const toObjectIds = (ids: string[]) => ids.map((id) => new Types.ObjectId(id));

const ensureCategoriesExist = async (categoryIds: string[]) => {
  const uniqueIds = [...new Set(categoryIds)];
  if (uniqueIds.length === 0) {
    return;
  }

  const count = await CategoryModel.countDocuments({ _id: { $in: toObjectIds(uniqueIds) } }).exec();
  if (count !== uniqueIds.length) {
    throw badRequest("One or more categories do not exist");
  }
};

export const listProducts = async (categoryId?: string) => {
  const query = productWithCategories();

  if (categoryId !== undefined) {
    query.where("categoryIds").equals(ensureObjectId(categoryId));
  }

  const products = await query.exec();
  return products.map((product) => shapeProduct(product));
};

export const getProduct = async (id: string) => {
  const product = await ProductModel.findById(ensureObjectId(id))
    .populate("categoryIds")
    .lean()
    .exec();
  if (!product) {
    throw notFound();
  }

  return shapeProduct(product);
};

export const createProduct = async (input: ProductInput) => {
  await ensureCategoriesExist(input.categoryIds);

  const created = await ProductModel.create({
    ...input,
    categoryIds: toObjectIds(input.categoryIds),
  });

  return getProduct(created.id);
};

export const updateProduct = async (id: string, input: ProductInput) => {
  const productId = ensureObjectId(id);
  await ensureCategoriesExist(input.categoryIds);

  const updated = await ProductModel.findByIdAndUpdate(
    productId,
    { ...input, categoryIds: toObjectIds(input.categoryIds) },
    { returnDocument: "after", runValidators: true },
  ).exec();

  if (!updated) {
    throw notFound();
  }

  return getProduct(updated.id);
};

export const deleteProduct = async (id: string) => {
  const productId = ensureObjectId(id);
  const product = await ProductModel.findById(productId).exec();
  if (!product) {
    throw notFound();
  }

  const hasOrders = await OrderModel.exists({ "products.productId": productId });
  if (hasOrders) {
    throw conflict("Product cannot be deleted while orders reference it");
  }

  await product.deleteOne();
};
