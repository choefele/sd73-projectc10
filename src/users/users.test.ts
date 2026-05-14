import { describe, expect, it } from "vitest";

import { createProduct } from "../shared/testHelpers.js";
import {
  api,
  createOrder,
  createUser,
  expectMongoFieldsHidden,
  userPayload,
} from "../shared/testHelpers.js";

describe("users API", () => {
  it("creates, lists, reads, updates, and deletes users without exposing passwords", async () => {
    const created = await createUser();

    expect(created).toMatchObject({ name: "Test User", email: "user@example.com" });
    expect(created).not.toHaveProperty("password");
    expect(created).toHaveProperty("createdAt");
    expect(created).toHaveProperty("updatedAt");
    expectMongoFieldsHidden(created);

    const list = await api().get("/users").expect(200);
    expect(list.body).toHaveLength(1);
    expect(list.body[0]).not.toHaveProperty("password");

    await api().get(`/users/${created.id}`).expect(200);

    const updated = await api()
      .put(`/users/${created.id}`)
      .send(userPayload("updated@example.com"))
      .expect(200);
    expect(updated.body.email).toBe("updated@example.com");
    expect(updated.body).not.toHaveProperty("password");

    await api().delete(`/users/${created.id}`).expect(204);
    await api().get(`/users/${created.id}`).expect(404);
  });

  it("validates required fields and email format", async () => {
    await api().post("/users").send({ name: "", email: "bad", password: "" }).expect(400);
  });

  it("returns 409 for duplicate email", async () => {
    await createUser("dupe@example.com");
    await api().post("/users").send(userPayload("dupe@example.com")).expect(409);
  });

  it("returns 404 for invalid ObjectId route params", async () => {
    await api().get("/users/not-an-id").expect(404);
  });

  it("blocks deleting users that are referenced by orders", async () => {
    const user = await createUser();
    const product = await createProduct([], 10);
    await createOrder(user.id, [{ productId: product.id, quantity: 1 }]);

    const response = await api().delete(`/users/${user.id}`).expect(409);
    expect(response.body.error).toContain("User cannot be deleted");
  });
});
