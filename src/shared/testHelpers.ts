import request from "supertest";
import { expect } from "vitest";

import { app } from "../app.js";

export const api = () => request(app);

export const userPayload = (email = "user@example.com") => ({
  name: "Test User",
  email,
  clerkUserId: `user_${email.replace(/[^a-z0-9]/gi, "_")}`,
});

export const createUser = async (email = "user@example.com") => {
  const response = await api().post("/users").send(userPayload(email)).expect(201);
  return response.body;
};

export const createCategory = async (name = "Category") => {
  const response = await api().post("/categories").send({ name }).expect(201);
  return response.body;
};

export const productPayload = (categoryIds: string[] = []) => ({
  name: "Product",
  description: "A useful product",
  price: 25,
  categoryIds,
});

export const createProduct = async (categoryIds: string[] = [], price = 25) => {
  const response = await api()
    .post("/products")
    .send({ ...productPayload(categoryIds), price })
    .expect(201);
  return response.body;
};

export const createOrder = async (
  clerkUserId: string,
  products: Array<{ productId: string; quantity: number }>,
) => {
  const response = await api()
    .post("/orders")
    .set("x-test-clerk-user-id", clerkUserId)
    .send({ products })
    .expect(201);
  return response.body;
};

export const expectMongoFieldsHidden = (body: Record<string, unknown>) => {
  expect(body).toHaveProperty("id");
  expect(body).not.toHaveProperty("_id");
  expect(body).not.toHaveProperty("__v");
};
