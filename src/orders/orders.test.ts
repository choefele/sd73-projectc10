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

    const created = await createOrder(user.id, [
      { productId: firstProduct.id, quantity: 2 },
      { productId: secondProduct.id, quantity: 3 },
    ]);

    expect(created.total).toBe(40);
    expect(created.user).toMatchObject({ id: user.id, email: user.email });
    expect(created.user).not.toHaveProperty("password");
    expect(created.products[0]).toMatchObject({ quantity: 2 });
    expect(created.products[0].product).toMatchObject({ id: firstProduct.id });
    expectMongoFieldsHidden(created);

    const list = await api().get("/orders").expect(200);
    expect(list.body).toHaveLength(1);

    const read = await api().get(`/orders/${created.id}`).expect(200);
    expect(read.body.total).toBe(40);

    const updated = await api()
      .put(`/orders/${created.id}`)
      .send({
        userId: user.id,
        products: [{ productId: secondProduct.id, quantity: 4 }],
      })
      .expect(200);
    expect(updated.body.total).toBe(20);

    await api().delete(`/orders/${created.id}`).expect(204);
    await api().get(`/orders/${created.id}`).expect(404);
  });

  it("validates referenced user and products", async () => {
    const user = await createUser();
    const product = await createProduct([], 10);
    const missingId = new Types.ObjectId().toString();

    await api()
      .post("/orders")
      .send({ userId: missingId, products: [{ productId: product.id, quantity: 1 }] })
      .expect(400);

    await api()
      .post("/orders")
      .send({ userId: user.id, products: [{ productId: missingId, quantity: 1 }] })
      .expect(400);
  });

  it("requires at least one product with a positive integer quantity", async () => {
    const user = await createUser();
    const product = await createProduct([], 10);

    await api().post("/orders").send({ userId: user.id, products: [] }).expect(400);
    await api()
      .post("/orders")
      .send({ userId: user.id, products: [{ productId: product.id, quantity: 0 }] })
      .expect(400);
  });

  it("returns 404 for invalid ObjectId route params", async () => {
    await api().get("/orders/not-an-id").expect(404);
  });
});
