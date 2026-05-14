import { Schema, model } from "mongoose";

export type Category = {
  name: string;
  createdAt: Date;
  updatedAt: Date;
};

const categorySchema = new Schema<Category>(
  {
    name: { type: String, required: true, trim: true },
  },
  { timestamps: true },
);

export const CategoryModel = model<Category>("Category", categorySchema);
