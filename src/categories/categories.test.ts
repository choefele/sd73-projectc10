import { describe, expect, it } from "vitest";

import {
  api,
  createCategory,
  createProduct,
  expectMongoFieldsHidden,
} from "../shared/testHelpers.js";

describe("categories API", () => {
  it("creates, lists, reads, updates, and deletes categories", async () => {
    const created = await createCategory("Books");
    expect(created.name).toBe("Books");
    expect(created).toHaveProperty("createdAt");
    expect(created).toHaveProperty("updatedAt");
    expectMongoFieldsHidden(created);

    const list = await api().get("/categories").expect(200);
    expect(list.body).toHaveLength(1);

    const read = await api().get(`/categories/${created.id}`).expect(200);
    expect(read.body.name).toBe("Books");

    const updated = await api()
      .put(`/categories/${created.id}`)
      .send({ name: "Stationery" })
      .expect(200);
    expect(updated.body.name).toBe("Stationery");

    await api().delete(`/categories/${created.id}`).expect(204);
    await api().get(`/categories/${created.id}`).expect(404);
  });

  it("validates required fields", async () => {
    await api().post("/categories").send({ name: "" }).expect(400);
  });

  it("returns 404 for invalid ObjectId route params", async () => {
    await api().get("/categories/not-an-id").expect(404);
  });

  it("blocks deleting categories that products reference", async () => {
    const category = await createCategory("Electronics");
    await createProduct([category.id]);

    const response = await api().delete(`/categories/${category.id}`).expect(409);
    expect(response.body.error).toContain("Category cannot be deleted");
  });
});
