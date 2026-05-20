import { describe, expect, it } from "vitest";

import {
  api,
  createOrder,
  createProduct,
  createUser,
  expectMongoFieldsHidden,
  userPayload,
} from "../shared/testHelpers.js";

describe("users API", () => {
  it("creates, lists, reads, updates, and deletes users with Clerk ids", async () => {
    const created = await createUser();

    expect(created).toMatchObject({
      name: "Test User",
      email: "user@example.com",
      clerkUserId: "user_user_example_com",
    });
    expect(created).toHaveProperty("createdAt");
    expect(created).toHaveProperty("updatedAt");
    expectMongoFieldsHidden(created);

    const list = await api().get("/users").expect(200);
    expect(list.body).toHaveLength(1);
    expect(list.body[0]).toHaveProperty("clerkUserId");

    await api().get(`/users/${created.id}`).expect(200);

    const updated = await api()
      .put(`/users/${created.id}`)
      .send(userPayload("updated@example.com"))
      .expect(200);
    expect(updated.body.email).toBe("updated@example.com");
    expect(updated.body.clerkUserId).toBe("user_updated_example_com");

    await api().delete(`/users/${created.id}`).expect(204);
    await api().get(`/users/${created.id}`).expect(404);
  });

  it("validates required fields, email format, and rejects extra password field", async () => {
    await api().post("/users").send({ name: "", email: "bad", clerkUserId: "" }).expect(400);
    await api()
      .post("/users")
      .send({ ...userPayload("extra@example.com"), password: "secret" })
      .expect(400);
  });

  it("returns 409 for duplicate email", async () => {
    await createUser("dupe@example.com");
    await api().post("/users").send(userPayload("dupe@example.com")).expect(409);
  });

  it("returns 409 for duplicate Clerk user ids", async () => {
    await createUser("first@example.com");
    await api()
      .post("/users")
      .send({ ...userPayload("second@example.com"), clerkUserId: "user_first_example_com" })
      .expect(409);
  });

  it("returns 404 for invalid ObjectId route params", async () => {
    await api().get("/users/not-an-id").expect(404);
  });

  it("blocks deleting users that are referenced by orders", async () => {
    const user = await createUser();
    const product = await createProduct([], 10);
    await createOrder(user.clerkUserId, [{ productId: product.id, quantity: 1 }]);

    const response = await api().delete(`/users/${user.id}`).expect(409);
    expect(response.body.error).toContain("User cannot be deleted");
  });
});
