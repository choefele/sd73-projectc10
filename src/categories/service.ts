import { conflict, notFound } from "../shared/errors.js";
import { ensureObjectId } from "../shared/ids.js";
import { ProductModel } from "../products/model.js";
import { CategoryModel } from "./model.js";
import type { CategoryInput } from "./schemas.js";

export const listCategories = () => CategoryModel.find().lean().exec();

export const getCategory = async (id: string) => {
  const category = await CategoryModel.findById(ensureObjectId(id)).lean().exec();
  if (!category) {
    throw notFound();
  }

  return category;
};

export const createCategory = async (input: CategoryInput) => {
  const created = await CategoryModel.create(input);
  return created.toObject();
};

export const updateCategory = async (id: string, input: CategoryInput) => {
  const updated = await CategoryModel.findByIdAndUpdate(ensureObjectId(id), input, {
    returnDocument: "after",
    runValidators: true,
  })
    .lean()
    .exec();

  if (!updated) {
    throw notFound();
  }

  return updated;
};

export const deleteCategory = async (id: string) => {
  const categoryId = ensureObjectId(id);
  const category = await CategoryModel.findById(categoryId).exec();
  if (!category) {
    throw notFound();
  }

  const hasProducts = await ProductModel.exists({ categoryIds: categoryId });
  if (hasProducts) {
    throw conflict("Category cannot be deleted while products reference it");
  }

  await category.deleteOne();
};
