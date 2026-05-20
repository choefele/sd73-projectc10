import { Types } from "mongoose";

import { ProductModel } from "../products/model.js";
import { badRequest, notFound } from "../shared/errors.js";
import { ensureObjectId } from "../shared/ids.js";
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

const findOrder = (userId: string, id: string) =>
  OrderModel.findOne({ _id: ensureObjectId(id), userId: toObjectId(userId) })
    .populate("userId")
    .populate("products.productId")
    .lean();

const prepareOrder = async (userId: string, input: OrderInput) => {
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
    userId: toObjectId(userId),
    products: input.products.map((item) => ({
      productId: toObjectId(item.productId),
      quantity: item.quantity,
    })),
    total,
  };
};

export const listOrders = async (userId: string) => {
  const orders = await OrderModel.find({ userId: toObjectId(userId) })
    .populate("userId")
    .populate("products.productId")
    .lean()
    .exec();
  return orders.map((order) => shapeOrder(order));
};

export const getOrder = async (userId: string, id: string) => {
  const order = await findOrder(userId, id).exec();
  if (!order) {
    throw notFound();
  }

  return shapeOrder(order);
};

export const createOrder = async (userId: string, input: OrderInput) => {
  const created = await OrderModel.create(await prepareOrder(userId, input));
  return getOrder(userId, created.id);
};

export const updateOrder = async (userId: string, id: string, input: OrderInput) => {
  const orderId = ensureObjectId(id);
  const localUserId = toObjectId(userId);
  const update = await prepareOrder(userId, input);
  const updated = await OrderModel.findOneAndUpdate({ _id: orderId, userId: localUserId }, update, {
    returnDocument: "after",
    runValidators: true,
  }).exec();

  if (!updated) {
    throw notFound();
  }

  return getOrder(userId, updated.id);
};

export const deleteOrder = async (userId: string, id: string) => {
  const deleted = await OrderModel.findOneAndDelete({
    _id: ensureObjectId(id),
    userId: toObjectId(userId),
  })
    .lean()
    .exec();
  if (!deleted) {
    throw notFound();
  }
};
