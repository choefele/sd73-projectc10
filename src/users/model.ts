import { Schema, model } from "mongoose";

export type User = {
  name: string;
  email: string;
  clerkUserId: string;
  createdAt: Date;
  updatedAt: Date;
};

const userSchema = new Schema<User>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    clerkUserId: { type: String, required: true, unique: true, trim: true },
  },
  { timestamps: true },
);

export const UserModel = model<User>("User", userSchema);
