import { Schema, Types, model } from "mongoose";

export type OrderProduct = {
  productId: Types.ObjectId;
  quantity: number;
};

export type Order = {
  userId: Types.ObjectId;
  products: OrderProduct[];
  total: number;
  createdAt: Date;
  updatedAt: Date;
};

const orderProductSchema = new Schema<OrderProduct>(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false },
);

const orderSchema = new Schema<Order>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    products: {
      type: [orderProductSchema],
      required: true,
      validate: [(v: unknown[]) => v.length > 0],
    },
    total: { type: Number, required: true, min: 0 },
  },
  { timestamps: true },
);

export const OrderModel = model<Order>("Order", orderSchema);
