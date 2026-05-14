import { Types } from "mongoose";

import { ProductModel } from "../products/model.js";
import { badRequest, notFound } from "../shared/errors.js";
import { ensureObjectId } from "../shared/ids.js";
import { UserModel } from "../users/model.js";
import { OrderModel } from "./model.js";
import type { OrderInput } from "./schemas.js";

type OrderRecord = Record<string, unknown> & {
  userId?: unknown;
  products?: Array<Record<string, unknown> & { productId?: unknown }>;
};

const toObjectId = (id: string) => new Types.ObjectId(id);

const shapeOrder = (order: OrderRecord) => {
  const { userId, products, ...rest } = order;

  return {
    ...rest,
    user: userId,
    products: (products ?? []).map(({ productId, ...product }) => ({
      ...product,
      product: productId,
    })),
  };
};

const findOrder = (id: string) =>
  OrderModel.findById(ensureObjectId(id)).populate("userId").populate("products.productId").lean();

const prepareOrder = async (input: OrderInput) => {
  const userId = toObjectId(input.userId);
  const userExists = await UserModel.exists({ _id: userId });
  if (!userExists) {
    throw badRequest("User does not exist");
  }

  const productIds = [...new Set(input.products.map((item) => item.productId))];
  const products = await ProductModel.find({ _id: { $in: productIds.map(toObjectId) } })
    .lean()
    .exec();

  if (products.length !== productIds.length) {
    throw badRequest("One or more products do not exist");
  }

  const prices = new Map(products.map((product) => [product._id.toString(), product.price]));
  const total = input.products.reduce((sum, item) => {
    const price = prices.get(item.productId);
    if (price === undefined) {
      throw badRequest("One or more products do not exist");
    }

    return sum + price * item.quantity;
  }, 0);

  return {
    userId,
    products: input.products.map((item) => ({
      productId: toObjectId(item.productId),
      quantity: item.quantity,
    })),
    total,
  };
};

export const listOrders = async () => {
  const orders = await OrderModel.find()
    .populate("userId")
    .populate("products.productId")
    .lean()
    .exec();
  return orders.map((order) => shapeOrder(order));
};

export const getOrder = async (id: string) => {
  const order = await findOrder(id).exec();
  if (!order) {
    throw notFound();
  }

  return shapeOrder(order);
};

export const createOrder = async (input: OrderInput) => {
  const created = await OrderModel.create(await prepareOrder(input));
  return getOrder(created.id);
};

export const updateOrder = async (id: string, input: OrderInput) => {
  const orderId = ensureObjectId(id);
  const update = await prepareOrder(input);
  const updated = await OrderModel.findByIdAndUpdate(orderId, update, {
    returnDocument: "after",
    runValidators: true,
  }).exec();

  if (!updated) {
    throw notFound();
  }

  return getOrder(updated.id);
};

export const deleteOrder = async (id: string) => {
  const deleted = await OrderModel.findByIdAndDelete(ensureObjectId(id)).lean().exec();
  if (!deleted) {
    throw notFound();
  }
};
