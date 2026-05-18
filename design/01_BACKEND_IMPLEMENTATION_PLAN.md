# Backend Implementation Plan

This plan translates `BACKEND_IMPLEMENTATION_BRIEF.md` into implementation steps for the eCommerce API.

## 1. Scaffold Project

- Initialize a Node.js TypeScript backend project using npm and native ESM.
- Scaffold equivalent files directly, following the referenced `choefele/sd73-swd/express` template style without copying it verbatim.
- Add scripts:
  - `npm run dev`
  - `npm run build`
  - `npm start`
  - `npm test`
  - `npm run typecheck`
  - `npm run format`
- Add `.env.example`, `.gitignore`, `tsconfig.json`, `tsconfig.build.json`, `vitest.config.ts`, and Prettier local config.
- Recommended linting best practice beyond TypeScript: add ESLint later with `typescript-eslint`, `eslint-config-prettier`, and focused rules for unused imports, promise handling, and import consistency. Keep v1 implementation limited to TypeScript checks plus Prettier unless linting is explicitly requested during implementation.

## 2. Install Dependencies

Runtime dependencies:

- `express`
- `mongoose`
- `mongodb`
- `zod`
- `bcrypt`
- Swagger/OpenAPI packages selected during implementation for the cleanest Express + TypeScript + Zod fit

Development dependencies:

- `typescript`
- `tsx`
- `vitest`
- `supertest`
- `mongodb-memory-server`
- `@types/express`
- `@types/node`
- `@types/supertest`
- `@types/bcrypt` if required by the selected bcrypt package/version
- `prettier`

## 3. App Shell And Shared Infrastructure

Create the base structure:

```text
src/
  app.ts
  db.ts
  server.ts
  testSetup.ts
  middleware/
    errorHandler.ts
    validateBody.ts
  shared/
    errors.ts
    ids.ts
    serialize.ts
```

Implementation details:

- `app.ts` exports the Express app without connecting to MongoDB or opening a port.
- `server.ts` reads `MONGO_URI`, `MONGO_DB`, `HOST`, and `PORT`, connects to MongoDB, starts listening, and shuts down gracefully.
- `db.ts` owns Mongoose connect/disconnect helpers.
- `validateBody.ts` validates request bodies with Zod.
- `errorHandler.ts` returns consistent `{ "error": "..." }` responses.
- `errors.ts` defines small typed HTTP error helpers for `400`, `404`, and `409`.
- `ids.ts` centralizes ObjectId validation; invalid route ids should produce `404`.
- `serialize.ts` converts MongoDB-specific fields into generic API fields: expose `id`, hide `_id`/`__v`, keep `createdAt`/`updatedAt`.
- Use `lean()` for read queries where it fits cleanly with population and serialization.

## 4. Domain Modules

Create resource folders:

```text
src/users/
  model.ts
  schemas.ts
  service.ts
  controllers.ts
  routes.ts
  users.test.ts

src/categories/
  model.ts
  schemas.ts
  service.ts
  controllers.ts
  routes.ts
  categories.test.ts

src/products/
  model.ts
  schemas.ts
  service.ts
  controllers.ts
  routes.ts
  products.test.ts

src/orders/
  model.ts
  schemas.ts
  service.ts
  controllers.ts
  routes.ts
  orders.test.ts
```

Use controllers for HTTP concerns and services for business rules. Keep route handlers thin.

## 5. Models And Validation

Implement Mongoose models and Zod request schemas.

Users:

- Fields: `name`, `email`, `password`.
- All fields required.
- Email must be valid and unique.
- Hash passwords with bcrypt before storage.
- Never expose `password` in responses.
- Duplicate email returns `409 Conflict`.

Categories:

- Field: `name`, required.
- Delete is blocked with `409 Conflict` if any product references the category.

Products:

- Fields: `name`, `description`, `price`, `categoryIds`.
- `name`, `description`, and `price` are required.
- `price >= 0`.
- `categoryIds` is optional and may be omitted or empty.
- If provided, every category id must exist.
- Delete is blocked with `409 Conflict` if any order references the product.
- Response shape exposes populated `categories`.

Orders:

- Fields: `userId`, `products`, `total`.
- `products` must contain at least one item.
- Each item has `productId` and positive integer `quantity`.
- Create/update fails if `userId` or any `productId` does not exist.
- `total` is calculated server-side from current product prices and quantities.
- Delete is allowed.
- Response shape exposes populated `user` and `products[].product`.

## 6. REST Endpoints

Implement unprefixed routes:

- `GET /users`
- `POST /users`
- `GET /users/:id`
- `PUT /users/:id`
- `DELETE /users/:id`
- `GET /categories`
- `POST /categories`
- `GET /categories/:id`
- `PUT /categories/:id`
- `DELETE /categories/:id`
- `GET /products`
- `GET /products?categoryId=...`
- `POST /products`
- `GET /products/:id`
- `PUT /products/:id`
- `DELETE /products/:id`
- `GET /orders`
- `POST /orders`
- `GET /orders/:id`
- `PUT /orders/:id`
- `DELETE /orders/:id`

Response conventions:

- List endpoints return bare arrays.
- Single-resource endpoints return bare objects.
- Create returns `201`.
- Update returns `200`.
- Delete returns `204 No Content`.
- Validation errors return `400`.
- Missing resources and invalid ObjectId route params return `404`.
- Duplicate email and referential integrity failures return `409`.
- All errors return `{ "error": "..." }`.

## 7. Swagger/OpenAPI

- Choose the cleanest Swagger/OpenAPI approach for Express + TypeScript + Zod during implementation.
- Expose Swagger UI at `/docs`.
- Expose the OpenAPI JSON at `/openapi.json`.
- Document all CRUD endpoints, request bodies, response shapes, and standard error responses.
- Keep generated docs aligned with the Zod schemas and actual response serialization.

## 8. Seed Data

Add seed support, likely as `src/seed.ts` plus an npm script such as `npm run seed`.

Seed dataset:

- 2 users.
- 3 categories.
- 5 products.
- 2 orders.
- Include products with zero categories, one category, and multiple categories.
- Hash seeded user passwords.
- Calculate seeded order totals through the same logic used by order creation/update.
- Require `MONGO_URI`/`MONGO_DB` from environment; do not commit secrets.

## 9. Postman Collection

Generate an importable Postman collection file, for example:

```text
postman/ecommerce-api.postman_collection.json
```

The collection should include:

- CRUD requests for users, categories, products, and orders.
- `GET /products?categoryId=...`.
- Representative invalid requests for validation/business-rule checks where practical.
- Collection variables such as `baseUrl`, `userId`, `categoryId`, `productId`, and `orderId`.

## 10. Documentation

Write `README.md` with:

- Project overview.
- Local setup.
- Environment variables.
- Development/build/start/typecheck/test/format/seed commands.
- Endpoint summary.
- Example request bodies.
- Swagger docs usage.
- Postman collection import/use instructions.
- MongoDB Atlas note: connection strings belong in `.env` and must not be committed.
- Out-of-scope notes for auth, frontend, CI, deployment, and payments.

## 11. Tests

Use Vitest, Supertest, and `mongodb-memory-server`.

Tests must cover the acceptance criteria:

- CRUD for users, categories, products, and orders.
- Request validation and required fields.
- Email format validation.
- Duplicate email returns `409`.
- Invalid ObjectId route params return `404`.
- Product category reference validation.
- Order user/product reference validation.
- Order total calculation.
- Order requires at least one product.
- Product filtering by `categoryId`.
- Referential delete blocking for categories, users, and products.
- Response shaping: no `password`, no `_id`, no `__v`, generic `id`, timestamps preserved.
- Populated product categories.
- Populated order user and product details.
- Delete returns `204`.
- Error responses use `{ "error": "..." }`.
- Swagger/OpenAPI endpoints are reachable.

## 12. Verification

Before implementation is considered complete, run and fix failures from:

```sh
npm test
npm run typecheck
npm run build
```

Also run Prettier formatting before final review:

```sh
npm run format
```
