import { Schema, Types, model } from "mongoose";

export type Product = {
  name: string;
  description: string;
  price: number;
  categoryIds: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
};

const productSchema = new Schema<Product>(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    categoryIds: [{ type: Schema.Types.ObjectId, ref: "Category" }],
  },
  { timestamps: true },
);

export const ProductModel = model<Product>("Product", productSchema);
