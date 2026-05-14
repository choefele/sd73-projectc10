import { connectDb, disconnectDb } from "./db.js";
import { CategoryModel } from "./categories/model.js";
import { OrderModel } from "./orders/model.js";
import { ProductModel } from "./products/model.js";
import { UserModel } from "./users/model.js";
import { createCategory } from "./categories/service.js";
import { createOrder } from "./orders/service.js";
import { createProduct } from "./products/service.js";
import { createUser } from "./users/service.js";

const resourceId = (resource: unknown) => {
  const record = resource as { _id?: unknown; id?: unknown };
  return String(record._id ?? record.id);
};

const mongoUri = process.env.MONGO_URI;
const mongoDb = process.env.MONGO_DB;

if (!mongoUri || !mongoDb) {
  throw new Error("MONGO_URI and MONGO_DB are required for seeding");
}

await connectDb(mongoUri, mongoDb);

await Promise.all([
  OrderModel.deleteMany({}),
  ProductModel.deleteMany({}),
  CategoryModel.deleteMany({}),
  UserModel.deleteMany({}),
]);

const [alice, ben] = await Promise.all([
  createUser({ name: "Alice Chen", email: "alice@example.com", password: "password123" }),
  createUser({ name: "Ben Rivera", email: "ben@example.com", password: "password123" }),
]);

const [apparel, electronics, home] = await Promise.all([
  createCategory({ name: "Apparel" }),
  createCategory({ name: "Electronics" }),
  createCategory({ name: "Home" }),
]);

const [shirt, headphones, lamp, giftCard, smartThermostat] = await Promise.all([
  createProduct({
    name: "Organic Cotton Shirt",
    description: "Soft everyday shirt",
    price: 29,
    categoryIds: [resourceId(apparel)],
  }),
  createProduct({
    name: "Wireless Headphones",
    description: "Noise-isolating over-ear headphones",
    price: 129,
    categoryIds: [resourceId(electronics)],
  }),
  createProduct({
    name: "Desk Lamp",
    description: "Adjustable LED task lamp",
    price: 45,
    categoryIds: [resourceId(home)],
  }),
  createProduct({
    name: "Gift Card",
    description: "Digital store credit",
    price: 50,
    categoryIds: [],
  }),
  createProduct({
    name: "Smart Thermostat",
    description: "Connected home climate control",
    price: 199,
    categoryIds: [resourceId(electronics), resourceId(home)],
  }),
]);

await Promise.all([
  createOrder({
    userId: resourceId(alice),
    products: [
      { productId: resourceId(shirt), quantity: 2 },
      { productId: resourceId(headphones), quantity: 1 },
    ],
  }),
  createOrder({
    userId: resourceId(ben),
    products: [
      { productId: resourceId(lamp), quantity: 1 },
      { productId: resourceId(giftCard), quantity: 1 },
      { productId: resourceId(smartThermostat), quantity: 1 },
    ],
  }),
]);

await disconnectDb();

console.log("Seed data inserted");
