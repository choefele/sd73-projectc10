# Backend Implementation Brief

This document is the source of truth for a future Codex implementation plan. It captures product behavior, architecture decisions, implementation constraints, and acceptance criteria.

## Current Status

- Workspace: `/Users/choefele/Projects/wcs/sd73-projectc10`
- Repository state: empty directory, not currently a git repository
- Brief status: ready for implementation planning

## Project Summary

Build a backend-only eCommerce API. The API allows clients to list and manage users, products, categories, and orders. Anonymous clients can create orders for existing users and products. No frontend is in scope.

## Product Goals

- Provide CRUD APIs for users, products, categories, and orders.
- Enforce product/category and order/user/product integrity on the server.
- Calculate order totals on the server from current product prices and requested quantities.
- Keep API responses safe and client-friendly by excluding sensitive fields and normalizing MongoDB identifiers.

## Users And Roles

- Anonymous API client only.
- No authentication or authorization in version 1.
- User records exist as order owners/customers, but users do not authenticate yet.

## Core Workflows

- Client creates, reads, updates, and deletes users.
- Client creates, reads, updates, and deletes categories.
- Client creates, reads, updates, and deletes products.
- Client filters products by category using `GET /products?categoryId=...`; for products with multiple categories, this returns products whose category list contains the requested category.
- Client creates, reads, updates, and deletes orders.
- Server validates referenced category, user, and product ids before accepting dependent writes.
- Server calculates order totals during order create/update.

## Functional Requirements

### CRUD Endpoints

| ID    | Requirement     | Description                                                                                                                              |
| ----- | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| FR019 | Users CRUD      | `GET /users`, `POST /users`, `GET /users/:id`, `PUT /users/:id`, `DELETE /users/:id`.                                                    |
| FR020 | Products CRUD   | `GET /products` with optional `?categoryId=` filter, `POST /products`, `GET /products/:id`, `PUT /products/:id`, `DELETE /products/:id`. |
| FR021 | Categories CRUD | `GET /categories`, `POST /categories`, `GET /categories/:id`, `PUT /categories/:id`, `DELETE /categories/:id`.                           |
| FR022 | Orders CRUD     | `GET /orders`, `POST /orders`, `GET /orders/:id`, `PUT /orders/:id`, `DELETE /orders/:id`.                                               |

### Business Rules

| ID    | Requirement                | Description                                                                                                                                                                        |
| ----- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FR016 | Product-Category Integrity | Create/update product must fail if any provided `categoryIds` entry does not reference an existing category. Products may have zero, one, or many categories.                      |
| FR017 | Order Integrity            | Create/update order must fail if `userId` or any `productId` does not exist.                                                                                                       |
| FR018 | Order Total Calculation    | Compute `total` from current product prices multiplied by requested quantities during order create/update on the server.                                                           |
| FR015 | Response Shaping           | Exclude sensitive fields such as `password`; convert MongoDB-specific fields into generic API fields by exposing `id`, hiding `_id`/`__v`, and preserving `createdAt`/`updatedAt`. |

### Validation Rules

- All model fields are required unless explicitly noted otherwise.
- `email` must be a valid email address.
- User `email` must be unique.
- `price` must be greater than or equal to `0`.
- Order item `quantity` must be a positive integer with minimum value `1`.
- Orders must contain at least one product item.
- Invalid MongoDB ObjectId route parameters should behave as not found and return `404`.
- Duplicate user email should return `409 Conflict`.

### Referential Integrity Rules

- Categories cannot be deleted while any product still references them.
- Users cannot be deleted while orders still reference them.
- Products cannot be deleted while orders still reference them.
- These blocked deletes should return a consistent error response.

## Non-Functional Requirements

- Backend-only API; no frontend work.
- Do not provision deployment infrastructure in version 1.
- Do not commit secrets or MongoDB Atlas connection strings.
- Use environment variables for runtime configuration.
- Keep implementation small and close to the referenced Express template.
- Provide enough tests to verify CRUD behavior, validation, business rules, response shaping, and error handling.
- Implement tests for the acceptance criteria and make sure they pass before considering the implementation complete.

## Out Of Scope For Version 1

- Frontend or mobile app.
- Authentication, login, sessions, JWTs, or role-based authorization.
- Payment processing.
- Inventory management.
- Shipping, fulfillment, tax, discounts, coupons, or returns.
- CI configuration.
- Deployment infrastructure.
- Background jobs or async workers.
- Third-party integrations beyond MongoDB Atlas.

## Technology Decisions

- Database: MongoDB.
- Data modeling library: Mongoose.
- Backend-only project; no frontend should be scaffolded.
- No authentication dependency should be added for version 1 unless needed for password hashing or future-proofing and explicitly confirmed.
- Runtime/platform: Node.js.
- Backend framework: Express.
- Language: TypeScript.
- Validation: Zod.
- Template/reference stack: use the `express` project from `https://github.com/choefele/sd73-swd/tree/main/express` as the implementation template.
- Module format: native ESM, matching the template's `"type": "module"` setup.
- Test framework: Vitest.
- API test library: Supertest.
- Test database: `mongodb-memory-server`, matching the template.
- Password hashing: bcrypt.
- Formatting: Prettier with a local project configuration.
- Package manager: npm, matching the template's `package-lock.json`.
- Expected scripts, following the template:
  - `npm run dev`: run `tsx watch --env-file-if-exists=.env src/server.ts`
  - `npm run build`: run `tsc --project tsconfig.build.json`
  - `npm start`: run `node --env-file-if-exists=.env dist/server.js`
  - `npm test`: run `vitest run`
  - `npm run typecheck`: run `tsc --noEmit`

## Architecture Decisions

Preferred principles:

- Organize code by domain/module where practical.
- Keep HTTP route handlers/controllers thin.
- Put business logic in services or use-case modules.
- Keep database access behind repositories, query modules, or the framework's established data-access boundary.
- Validate request inputs at API boundaries.
- Return consistent JSON error responses.
- Centralize configuration, logging, authentication, authorization, and error handling.
- Prefer explicit, maintainable code over clever abstraction.

Template-derived structure:

```text
src/
  app.ts
  db.ts
  server.ts
  testSetup.ts
  middleware/
    errorHandler.ts
    validateBody.ts
  users/
    controllers.ts
    model.ts
    routes.ts
    users.test.ts
  categories/
    controllers.ts
    model.ts
    routes.ts
    categories.test.ts
  products/
    controllers.ts
    model.ts
    routes.ts
    products.test.ts
  orders/
    controllers.ts
    model.ts
    routes.ts
    orders.test.ts
```

The implementation may add small service/helper files inside a resource folder when business rules would otherwise make controllers too large. For this project, product/category integrity and order total calculation are the main candidates for a `service.ts` or equivalent helper inside the relevant module.

Template conventions to preserve:

- Export the Express app from `src/app.ts`.
- Keep database connection startup in `src/server.ts`.
- Keep MongoDB connect/disconnect helpers in `src/db.ts`.
- Use Express routers mounted from each resource module.
- Use shared Zod request-body validation middleware.
- Use centralized Express error handling middleware.
- Convert MongoDB-specific fields into generic API fields at response boundaries: expose `id`, do not expose `_id` or `__v`, and keep `createdAt`/`updatedAt`.
- Do not mandate Mongoose virtuals; use the cleanest serialization approach for this project.
- Use Mongoose `lean()` for read queries where applicable and where it does not make response shaping or population logic harder to maintain.

Implementation choices:

- Scaffold equivalent files directly instead of copying the template verbatim first.
- Use Prettier with a local config.
- Suggest best-practice linting options beyond TypeScript in the implementation plan, but do not overcomplicate the first implementation.
- Codex should choose the cleanest Swagger/OpenAPI option for Express + TypeScript + Zod.

## Data Model

### User

Requirement ID: FR011

- `name`: string, required
- `email`: string, required, valid email
- `password`: string, required, stored as bcrypt hash
- Email must be unique at the database or application layer.
- `password` must never be returned in API responses.

### Category

Requirement ID: FR012

- `name`: string, required

### Product

Requirement ID: FR013

- `name`: string, required
- `description`: string, required
- `price`: number, required, must be greater than or equal to `0`
- `categoryIds`: optional array of MongoDB ObjectId references to `Category`; zero, one, or many categories are allowed

### Order

Requirement ID: FR014

- `userId`: MongoDB ObjectId reference to `User`, required
- `products`: required array of `{ productId: ObjectId ref to Product, quantity: positive integer }`
- `total`: number, calculated by the server
- timestamps enabled

## API Contract

General API decisions:

- Routes are unprefixed: use `/users`, `/products`, `/categories`, and `/orders`, matching the template style.
- Collection responses return bare JSON arrays, not response envelopes.
- Single-resource responses return the resource object directly, not response envelopes.
- Successful create requests return `201` with the created resource object.
- Successful update requests return `200` with the updated resource object.
- Successful delete requests return `204 No Content` with an empty response body.
- `PUT` is full replacement/update semantics: clients must send the full writable object for the resource.
- List endpoints return all records for version 1; no pagination or sorting is required.
- Missing resources return `404`.
- Invalid MongoDB ObjectId values in route parameters return `404`.
- Duplicate user email returns `409 Conflict`.
- Validation errors return `400 Bad Request`.
- Referential integrity errors return `409 Conflict`.
- All error responses use a consistent JSON shape:

```json
{
  "error": "Human-readable error message"
}
```

Confirmed resource routes:

- `GET /users`
- `POST /users`
- `GET /users/:id`
- `PUT /users/:id`
- `DELETE /users/:id`
- `GET /products`
- `GET /products?categoryId=...`
- `POST /products`
- `GET /products/:id`
- `PUT /products/:id`
- `DELETE /products/:id`
- `GET /categories`
- `POST /categories`
- `GET /categories/:id`
- `PUT /categories/:id`
- `DELETE /categories/:id`
- `GET /orders`
- `POST /orders`
- `GET /orders/:id`
- `PUT /orders/:id`
- `DELETE /orders/:id`

Open API decisions:

- None currently.

Request body shapes:

`POST /users` and `PUT /users/:id`

```json
{
  "name": "Ada Lovelace",
  "email": "ada@example.com",
  "password": "secret123"
}
```

`POST /categories` and `PUT /categories/:id`

```json
{
  "name": "Books"
}
```

`POST /products` and `PUT /products/:id`

```json
{
  "name": "Book",
  "description": "A good book",
  "price": 12.99,
  "categoryIds": ["..."]
}
```

`categoryIds` may be omitted or supplied as an empty array when a product has no categories.

`POST /orders` and `PUT /orders/:id`

```json
{
  "userId": "...",
  "products": [
    {
      "productId": "...",
      "quantity": 2
    }
  ]
}
```

The `products` array must contain at least one item.

Response population decisions:

- Product responses should include populated category details.
- Product responses should use `categories`, not `categoryIds`, when returning populated category details.
- Order responses should include embedded user details and product details.
- Order responses should use `user`, not `userId`, and `products[].product`, not `products[].productId`, when returning populated details.
- Populated user details must still exclude `password`.
- Populated objects must follow the same id normalization rules as top-level resources.

Product response shape:

```json
{
  "id": "...",
  "name": "...",
  "description": "...",
  "price": 10,
  "categories": [
    {
      "id": "...",
      "name": "..."
    }
  ],
  "createdAt": "...",
  "updatedAt": "..."
}
```

Order response shape:

```json
{
  "id": "...",
  "user": {
    "id": "...",
    "name": "...",
    "email": "..."
  },
  "products": [
    {
      "product": {
        "id": "...",
        "name": "...",
        "description": "...",
        "price": 10,
        "categories": [
          {
            "id": "...",
            "name": "..."
          }
        ]
      },
      "quantity": 2
    }
  ],
  "total": 20,
  "createdAt": "...",
  "updatedAt": "..."
}
```

## Authentication And Authorization

- No authentication in version 1.
- No authorization in version 1.
- Anonymous API clients can call all endpoints.
- User passwords are stored hashed with bcrypt even though login is out of scope for version 1.
- User passwords must not be exposed in responses.

## Integrations

- MongoDB Atlas for the online database.
- The database already exists.
- The connection string will be provided by the user when needed.
- The connection string must be supplied through environment configuration and must not be committed.
- No other third-party integrations are in scope for version 1.

## Background Jobs And Async Processing

- No background jobs or async workers are required for version 1.

## Observability

- Keep basic request/runtime behavior aligned with the referenced template.
- Centralized error handling is required.
- No advanced logging, tracing, metrics, or monitoring integration is required for version 1.

## Testing Requirements

- Use Vitest with Node environment.
- Use Supertest for API endpoint tests.
- Use `mongodb-memory-server` so tests do not require a local MongoDB instance.
- Use template-style colocated tests under `src/**/*.test.ts`.
- Implement tests that cover the acceptance criteria.
- Before completion, verify that the relevant local checks pass, including `npm test`, `npm run typecheck`, and `npm run build`.
- Cover validation failures and successful CRUD behavior.
- Cover validation rules:
  - all required fields are enforced, with `categoryIds` optional for products.
  - email must be valid.
  - duplicate email returns `409`.
  - price cannot be negative.
  - order quantity must be a positive integer.
  - invalid ObjectId route parameters return `404`.
- Cover business rules:
  - product create/update rejects missing category references.
  - order create/update rejects missing user references.
  - order create/update rejects missing product references.
  - order create/update calculates totals using current stored product prices.
  - category delete is blocked while products reference it.
  - user delete is blocked while orders reference it.
  - product delete is blocked while orders reference it.
- Cover response shaping:
  - user responses never expose `password`.
  - returned resources expose generic `id` instead of MongoDB `_id`.
  - returned resources do not expose `__v`.
  - returned resources keep `createdAt` and `updatedAt`.
  - product responses include populated category details.
  - order responses include embedded user and product details.
- Cover API response conventions:
  - create returns `201` and the created object.
  - update returns `200` and the updated object.
  - delete returns `204` with no response body.
  - validation errors return `400`.
  - not found responses return `404` and the standard error shape.
  - duplicate email and referential integrity errors return `409`.
  - validation/business-rule errors return the standard error shape.

## Local Development Requirements

- Use `.env` for local configuration when present.
- Required environment variables should include:
  - `MONGO_URI`
  - `MONGO_DB`
  - `PORT`
  - `HOST`
- Runtime startup should connect to MongoDB before listening for HTTP requests.
- App construction should be separate from server startup so tests can import the Express app without opening a network port.
- Include seed data support for local development.
- Seed data must not require committing real Atlas credentials.
- Default seed dataset:
  - 2 users.
  - 3 categories.
  - 5 products.
  - 2 orders.
- Seeded products should exercise zero-category, single-category, and multi-category product cases.

## Deployment Requirements

- Deployment is out of scope for version 1.
- The app should still be deployable later through standard Node.js environment variables and `npm run build`/`npm start`.

## Documentation Requirements

- Generate Swagger/OpenAPI documentation.
- Swagger docs should be available from the running API, preferably at `/docs`.
- The generated OpenAPI spec should be available as JSON, preferably at `/openapi.json`.
- Generate a Postman collection file that can be imported into Postman to try the API.
- The Postman collection should include requests for all CRUD endpoints and representative validation/business-rule cases where practical.
- The Postman collection should use variables for base URL and reusable ids where practical.
- Include a README with:
  - project overview.
  - required Node/npm setup.
  - environment variables.
  - development, build, start, typecheck, and test commands.
  - endpoint summary.
  - basic request examples for users, categories, products, and orders.
  - seed data instructions.
  - generated Swagger/OpenAPI documentation instructions.
  - Postman collection import/use instructions.
  - note that MongoDB Atlas connection strings belong in `.env` and must not be committed.

## Acceptance Criteria

- All CRUD endpoints for users, products, categories, and orders are implemented.
- Routes are unprefixed, for example `/users`, `/products`, `/categories`, and `/orders`.
- Collection responses return bare arrays.
- Single-resource responses return resource objects directly.
- Successful deletes return `204 No Content`.
- `PUT` endpoints require full writable resource input.
- Error responses consistently use `{ "error": "..." }`.
- Validation errors return `400 Bad Request`.
- Duplicate email and referential integrity failures return `409 Conflict`.
- All fields are required unless explicitly excluded; product `categoryIds` is optional.
- Duplicate email returns `409 Conflict`.
- Invalid ObjectId route parameters return `404`.
- List endpoints return all records without pagination for version 1.
- Products may have zero, one, or many categories.
- Product create/update rejects any non-existent category id in `categoryIds`.
- Order create/update rejects non-existent `userId` and product ids.
- Orders require at least one product item.
- Order create/update calculates `total` server-side from current product prices and quantities.
- Category delete is blocked if products reference it.
- User delete is blocked if orders reference it.
- Product delete is blocked if orders reference it.
- Product responses include populated category details as `categories`.
- Order responses include embedded user and product details.
- Seed data support is included.
- Local scripts are included; CI is not required.
- Deployment is out of scope.
- MongoDB Atlas is supported through environment variables.
- User passwords are hashed with bcrypt before storage.
- API responses exclude `password`.
- API responses convert MongoDB-specific fields to generic fields: expose `id`, hide `_id`/`__v`, and keep `createdAt`/`updatedAt`.
- Product listing supports filtering by `categoryId`.
- Swagger/OpenAPI docs are generated.
- A Postman collection file is generated and documented.
- Tests covering the acceptance criteria pass.
- `npm test`, `npm run typecheck`, and `npm run build` pass.

## Open Questions

### Technical Scope

- None currently.

### Quality Bar

- None currently.

## Decisions Log

| Date       | Decision                                                                                             | Rationale                                                                                                  |
| ---------- | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| 2026-05-14 | Start from an empty project directory.                                                               | The target workspace has no existing source files or git metadata.                                         |
| 2026-05-14 | Build a backend-only eCommerce API.                                                                  | User specified products, categories, users, and orders with no frontend.                                   |
| 2026-05-14 | Use MongoDB with Mongoose models.                                                                    | User provided data model requirements explicitly labeled as Mongoose.                                      |
| 2026-05-14 | No authentication or authorization in version 1.                                                     | User specified anonymous users only and no auth yet.                                                       |
| 2026-05-14 | Use Node.js, Express, Mongoose, Zod, and TypeScript.                                                 | User selected this stack explicitly.                                                                       |
| 2026-05-14 | Use the `choefele/sd73-swd` Express template as the stack reference.                                 | User requested that repo's `express` project as the template.                                              |
| 2026-05-14 | Use Vitest, Supertest, and mongodb-memory-server for tests.                                          | This matches the referenced Express template.                                                              |
| 2026-05-14 | Use unprefixed REST routes.                                                                          | User selected `/users`, `/products`, etc.                                                                  |
| 2026-05-14 | Return bare arrays/objects instead of response envelopes.                                            | User selected bare arrays for lists and direct objects for creates.                                        |
| 2026-05-14 | Return `204 No Content` for successful deletes.                                                      | User selected empty delete responses.                                                                      |
| 2026-05-14 | Treat `PUT` as full object update.                                                                   | User selected full-object `PUT` semantics.                                                                 |
| 2026-05-14 | Hash stored passwords with bcrypt.                                                                   | User selected bcrypt despite no authentication in version 1.                                               |
| 2026-05-14 | Require model fields except optional product `categoryIds`, and validate email, price, and quantity. | User selected all fields required, then revised product categories to optional many.                       |
| 2026-05-14 | Return `409 Conflict` for duplicate email.                                                           | User selected `409`.                                                                                       |
| 2026-05-14 | Return `404` for invalid MongoDB ObjectId route params.                                              | User selected `404`.                                                                                       |
| 2026-05-14 | Block deletes that would break category/product/order references.                                    | User selected no referential deletes.                                                                      |
| 2026-05-14 | Populate category details in product responses and user/product details in order responses.          | User selected embedded related details.                                                                    |
| 2026-05-14 | Return `400` for validation errors and `409` for referential integrity errors.                       | User selected these status codes.                                                                          |
| 2026-05-14 | Return all records from list endpoints in version 1.                                                 | User selected no pagination.                                                                               |
| 2026-05-14 | Include seed data support.                                                                           | User selected seed data.                                                                                   |
| 2026-05-14 | Do not include CI; local scripts are enough.                                                         | User selected local scripts.                                                                               |
| 2026-05-14 | Keep deployment out of scope.                                                                        | User selected deployment out of scope.                                                                     |
| 2026-05-14 | Use MongoDB Atlas through a user-provided connection string.                                         | User said the online Atlas database already exists and the connection string will be provided when needed. |
| 2026-05-14 | Products can have zero, one, or many categories.                                                     | User revised product categories to be optional with `0..n` categories allowed.                             |
| 2026-05-14 | Generate Swagger/OpenAPI docs.                                                                       | User requested generated Swagger docs instead of README-only API docs.                                     |
| 2026-05-14 | Use the confirmed request body shapes for users, categories, products, and orders.                   | User approved the proposed shapes, with product categories revised to optional many.                       |
| 2026-05-14 | Seed 2 users, 3 categories, 5 products, and 2 orders.                                                | User approved the proposed default seed dataset.                                                           |
| 2026-05-14 | Orders must contain at least one product item.                                                       | User approved the recommendation.                                                                          |
| 2026-05-14 | Let Codex choose the Swagger/OpenAPI library.                                                        | User approved the recommendation to choose the cleanest Express + TypeScript + Zod option.                 |
| 2026-05-14 | Generate an importable Postman collection.                                                           | User requested a file for trying the API in Postman.                                                       |
| 2026-05-14 | Scaffold equivalent files directly instead of copying the template verbatim.                         | User selected this architecture choice.                                                                    |
| 2026-05-14 | Use generic response serialization instead of mandating Mongoose virtuals.                           | User wants MongoDB-specific fields transformed into generic API fields while preserving timestamps.        |
| 2026-05-14 | Use `lean()` where applicable.                                                                       | User requested best performance where it fits cleanly.                                                     |
| 2026-05-14 | Add Prettier with local config and suggest linting best practices.                                   | User requested formatting and linting guidance beyond TypeScript.                                          |
| 2026-05-14 | Tests must cover acceptance criteria and pass before completion.                                     | User requested implementation tests for acceptance criteria and passing verification.                      |
