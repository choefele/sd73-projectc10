import { Types } from "mongoose";
import { describe, expect, it } from "vitest";

import {
  api,
  createOrder,
  createProduct,
  createUser,
  expectMongoFieldsHidden,
} from "../shared/testHelpers.js";

describe("orders API", () => {
  it("creates, lists, reads, updates, and deletes orders with calculated totals", async () => {
    const user = await createUser();
    const firstProduct = await createProduct([], 12.5);
    const secondProduct = await createProduct([], 5);

    const created = await createOrder(user.clerkUserId, [
      { productId: firstProduct.id, quantity: 2 },
      { productId: secondProduct.id, quantity: 3 },
    ]);

    expect(created.total).toBe(40);
    expect(created.user).toMatchObject({ id: user.id, email: user.email });
    expect(created.products[0]).toMatchObject({ quantity: 2 });
    expect(created.products[0].product).toMatchObject({ id: firstProduct.id });
    expectMongoFieldsHidden(created);

    const list = await api()
      .get("/orders")
      .set("x-test-clerk-user-id", user.clerkUserId)
      .expect(200);
    expect(list.body).toHaveLength(1);

    const read = await api()
      .get(`/orders/${created.id}`)
      .set("x-test-clerk-user-id", user.clerkUserId)
      .expect(200);
    expect(read.body.total).toBe(40);

    const updated = await api()
      .put(`/orders/${created.id}`)
      .set("x-test-clerk-user-id", user.clerkUserId)
      .send({
        products: [{ productId: secondProduct.id, quantity: 4 }],
      })
      .expect(200);
    expect(updated.body.total).toBe(20);

    await api()
      .delete(`/orders/${created.id}`)
      .set("x-test-clerk-user-id", user.clerkUserId)
      .expect(204);
    await api()
      .get(`/orders/${created.id}`)
      .set("x-test-clerk-user-id", user.clerkUserId)
      .expect(404);
  });

  it("requires authentication for order requests", async () => {
    await api().get("/orders").expect(401);
    await api().post("/orders").send({ products: [] }).expect(401);
  });

  it("returns 403 when the authenticated Clerk user is not linked locally", async () => {
    const response = await api()
      .get("/orders")
      .set("x-test-clerk-user-id", "user_missing")
      .expect(403);
    expect(response.body.error).toBe("Authenticated user is not linked to a local user");
  });

  it("validates referenced products", async () => {
    const user = await createUser();
    const missingId = new Types.ObjectId().toString();

    await api()
      .post("/orders")
      .set("x-test-clerk-user-id", user.clerkUserId)
      .send({ products: [{ productId: missingId, quantity: 1 }] })
      .expect(400);
  });

  it("requires at least one product with a positive integer quantity", async () => {
    const user = await createUser();
    const product = await createProduct([], 10);

    await api()
      .post("/orders")
      .set("x-test-clerk-user-id", user.clerkUserId)
      .send({ products: [] })
      .expect(400);
    await api()
      .post("/orders")
      .set("x-test-clerk-user-id", user.clerkUserId)
      .send({ products: [{ productId: product.id, quantity: 0 }] })
      .expect(400);
  });

  it("only lists, reads, updates, and deletes orders owned by the authenticated user", async () => {
    const owner = await createUser("owner@example.com");
    const otherUser = await createUser("other@example.com");
    const firstProduct = await createProduct([], 10);
    const secondProduct = await createProduct([], 7);

    const ownedOrder = await createOrder(owner.clerkUserId, [
      { productId: firstProduct.id, quantity: 1 },
    ]);
    const otherOrder = await createOrder(otherUser.clerkUserId, [
      { productId: secondProduct.id, quantity: 2 },
    ]);

    const list = await api()
      .get("/orders")
      .set("x-test-clerk-user-id", owner.clerkUserId)
      .expect(200);
    expect(list.body.map((order: { id: string }) => order.id)).toEqual([ownedOrder.id]);

    await api()
      .get(`/orders/${otherOrder.id}`)
      .set("x-test-clerk-user-id", owner.clerkUserId)
      .expect(404);
    await api()
      .put(`/orders/${otherOrder.id}`)
      .set("x-test-clerk-user-id", owner.clerkUserId)
      .send({ products: [{ productId: firstProduct.id, quantity: 3 }] })
      .expect(404);
    await api()
      .delete(`/orders/${otherOrder.id}`)
      .set("x-test-clerk-user-id", owner.clerkUserId)
      .expect(404);
  });

  it("returns 404 for invalid ObjectId route params", async () => {
    const user = await createUser();
    await api().get("/orders/not-an-id").set("x-test-clerk-user-id", user.clerkUserId).expect(404);
  });
});
