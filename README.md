# eCommerce API

Backend-only Express API for users, categories, products, and orders. It uses TypeScript, MongoDB, Mongoose, Zod validation, bcrypt password hashing, Vitest, Supertest, and Swagger UI.

## Setup

```bash
npm install
cp .env.example .env
npm run dev
```

Put MongoDB connection details in `.env`; do not commit Atlas connection strings or secrets.

## Environment

- `MONGO_URI`: MongoDB connection URI.
- `MONGO_DB`: database name.
- `HOST`: server host, defaults to `127.0.0.1`.
- `PORT`: server port, defaults to `3000`.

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
- `GET /orders`, `POST /orders`, `GET /orders/:id`, `PUT /orders/:id`, `DELETE /orders/:id`
- `GET /docs`: Swagger UI
- `GET /openapi.json`: OpenAPI document

## Example Bodies

Create user:

```json
{
  "name": "Alice Chen",
  "email": "alice@example.com",
  "password": "password123"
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
  "userId": "665f1b0d9e06a6f129b9f101",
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

Responses expose `id`, `createdAt`, and `updatedAt`, and hide MongoDB internals such as `_id` and `__v`. User passwords are never returned.

## Seed Data

`npm run seed` clears the configured database and inserts:

- 2 users
- 3 categories
- 5 products, including zero, one, and multiple category examples
- 2 orders with totals calculated through the order service

## Postman

Import `postman/ecommerce-api.postman_collection.json`. The collection uses a `baseUrl` variable that defaults to `http://127.0.0.1:3000`, plus resource id variables for common workflows.

## Out Of Scope

Version 1 intentionally excludes authentication, frontend work, CI, deployment infrastructure, payments, shipping, taxes, inventory, and background jobs.
