import { Types } from "mongoose";
import { describe, expect, it } from "vitest";

import {
  api,
  createCategory,
  createOrder,
  createProduct,
  createUser,
  expectMongoFieldsHidden,
} from "../shared/testHelpers.js";

describe("products API", () => {
  it("creates, lists, filters, reads, updates, and deletes products with populated categories", async () => {
    const category = await createCategory("Electronics");
    const otherCategory = await createCategory("Home");
    const created = await createProduct([category.id], 50);
    await createProduct([otherCategory.id], 75);

    expect(created).toMatchObject({ name: "Product", price: 50 });
    expect(created.categories).toHaveLength(1);
    expect(created.categories[0]).toMatchObject({ id: category.id, name: "Electronics" });
    expectMongoFieldsHidden(created);

    const filtered = await api().get(`/products?categoryId=${category.id}`).expect(200);
    expect(filtered.body).toHaveLength(1);
    expect(filtered.body[0].id).toBe(created.id);

    const read = await api().get(`/products/${created.id}`).expect(200);
    expect(read.body.categories[0].id).toBe(category.id);

    const updated = await api()
      .put(`/products/${created.id}`)
      .send({ name: "Updated", description: "Changed", price: 60, categoryIds: [] })
      .expect(200);
    expect(updated.body).toMatchObject({ name: "Updated", price: 60, categories: [] });

    await api().delete(`/products/${created.id}`).expect(204);
    await api().get(`/products/${created.id}`).expect(404);
  });

  it("allows products with zero categories", async () => {
    const product = await createProduct([]);
    expect(product.categories).toEqual([]);
  });

  it("validates price and category references", async () => {
    await api()
      .post("/products")
      .send({ name: "Bad", description: "Bad", price: -1, categoryIds: [] })
      .expect(400);

    await api()
      .post("/products")
      .send({
        name: "Bad",
        description: "Bad",
        price: 1,
        categoryIds: [new Types.ObjectId().toString()],
      })
      .expect(400);
  });

  it("returns 404 for invalid ObjectId route params", async () => {
    await api().get("/products/not-an-id").expect(404);
  });

  it("blocks deleting products that orders reference", async () => {
    const user = await createUser();
    const product = await createProduct([], 10);
    await createOrder(user.clerkUserId, [{ productId: product.id, quantity: 1 }]);

    const response = await api().delete(`/products/${product.id}`).expect(409);
    expect(response.body.error).toContain("Product cannot be deleted");
  });
});
