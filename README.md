# eCommerce API

Backend-only Express API for users, categories, products, and Clerk-protected orders. It uses TypeScript, MongoDB, Mongoose, Zod validation, Clerk authentication, Vitest, Supertest, and Swagger UI.

## Setup

```bash
npm install
cp .env.example .env
npm run dev
```

Put MongoDB and Clerk connection details in `.env`; do not commit Atlas connection strings or Clerk secrets.

## Environment

- `MONGO_URI`: MongoDB connection URI.
- `MONGO_DB`: database name.
- `HOST`: server host, defaults to `127.0.0.1`.
- `PORT`: server port, defaults to `3000`.
- `CLERK_PUBLISHABLE_KEY`: Clerk publishable key.
- `CLERK_SECRET_KEY`: Clerk secret key.

## Commands

```bash
npm run dev
npm run build
npm start
npm test
npm run typecheck
npm run format
npm run seed
```

## Endpoints

- `GET /users`, `POST /users`, `GET /users/:id`, `PUT /users/:id`, `DELETE /users/:id`
- `GET /categories`, `POST /categories`, `GET /categories/:id`, `PUT /categories/:id`, `DELETE /categories/:id`
- `GET /products`, `GET /products?categoryId=...`, `POST /products`, `GET /products/:id`, `PUT /products/:id`, `DELETE /products/:id`
- `GET /orders`, `POST /orders`, `GET /orders/:id`, `PUT /orders/:id`, `DELETE /orders/:id` (protected)
- `GET /docs`: Swagger UI
- `GET /openapi.json`: OpenAPI document

## Authentication

Clerk validates session tokens for all `/orders` endpoints. Send protected order requests with:

```text
Authorization: Bearer <Clerk session JWT>
```

Local MongoDB users remain the customer/profile records used by orders. Link a local user to Clerk by setting `clerkUserId` to the matching Clerk user id from the Clerk Dashboard. Order ownership is always derived from the authenticated Clerk user; `userId` is not accepted in order request bodies.

## Example Bodies

Create user:

```json
{
  "name": "Alice Chen",
  "email": "alice@example.com",
  "clerkUserId": "user_..."
}
```

Create product:

```json
{
  "name": "Wireless Headphones",
  "description": "Noise-isolating over-ear headphones",
  "price": 129,
  "categoryIds": ["665f1b0d9e06a6f129b9f100"]
}
```

Create order:

```json
{
  "products": [
    {
      "productId": "665f1b0d9e06a6f129b9f102",
      "quantity": 2
    }
  ]
}
```

Order totals are calculated by the server from current product prices.

## Response Shape

Responses expose `id`, `createdAt`, and `updatedAt`, and hide MongoDB internals such as `_id` and `__v`.

## Seed Data

`npm run seed` clears the configured database and inserts:

- 2 users
- 3 categories
- 5 products, including zero, one, and multiple category examples
- 2 orders with totals calculated through the order service

Seeded `clerkUserId` values are placeholders. Replace them with real Clerk user ids if you want to use seeded users with real Clerk session tokens.

## Postman

Import `postman/ecommerce-api.postman_collection.json`. The collection uses a `baseUrl` variable that defaults to `http://127.0.0.1:3000`, plus resource id variables for common workflows.

### Test Protected Orders With Clerk

This collection includes a no-frontend Clerk testing flow in the `Clerk Auth Setup` folder. It uses Clerk's Backend API to create a test session and session JWT for a known Clerk user.

1. Start the API:

```bash
npm run dev
```

2. In Postman, import `postman/ecommerce-api.postman_collection.json`.
3. Set these collection variables:
   - `baseUrl`: your local API URL, usually `http://127.0.0.1:3000`.
   - `clerkSecretKey`: your Clerk secret key, such as `sk_test_...`.
   - `clerkUserId`: the Clerk user id to test as, such as `user_...`.
4. Run `Clerk Auth Setup > Create Clerk Session`.
   - This request calls Clerk's Backend API with `clerkUserId`.
   - Its Tests script saves the returned session id into `clerkSessionId`.
5. Run `Clerk Auth Setup > Create Clerk Session Token`.
   - This request uses `clerkSessionId`.
   - Its Tests script saves the returned JWT into `clerkSessionToken`.
   - Re-run this request when the token expires.
6. Run `Users > Create User`.
   - The request body uses `{{clerkUserId}}`.
   - Copy the returned local user `id` into the `userId` variable if you need user read/update/delete requests.
7. Create any required category/product data:
   - Run `Categories > Create Category`, then copy the returned `id` into `categoryId` if you want products linked to a category.
   - Run `Products > Create Product`, then copy the returned `id` into `productId`.
8. Run protected order requests from the `Orders` folder.
   - The Orders folder uses Bearer auth with `{{clerkSessionToken}}`.
   - `Create Order` and `Update Order` only send `products`; do not send `userId`.
   - Copy a created order's `id` into `orderId` for get/update/delete requests.

Clear `clerkSessionToken` to verify unauthenticated order requests return `401`.

Postman passes values between requests with Tests scripts. For example, `Create Clerk Session` stores the session id like this:

```js
const body = pm.response.json();
pm.collectionVariables.set("clerkSessionId", body.id);
```

`Create Clerk Session Token` stores the JWT like this:

```js
const body = pm.response.json();
const token = body.jwt || body.token;
pm.collectionVariables.set("clerkSessionToken", token);
```

Do not commit or share real Clerk secret keys. Keep `clerkSecretKey` in your local Postman collection or environment only.

## Out Of Scope

Version 1 intentionally excludes frontend work, CI, deployment infrastructure, payments, shipping, taxes, inventory, and background jobs.
