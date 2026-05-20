# Clerk Authentication Implementation Plan

Date: 2026-05-18

This plan implements `design/02_CLERK_AUTHENTICATION_DESIGN.md`. It is written
for a future implementation pass; do not change application code until the design
has been reviewed.

## 1. Dependencies And Environment

Install runtime dependency:

```bash
npm install @clerk/express
```

Update `.env.example`:

```text
CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
```

Do not add real Clerk keys to the repository.

Optional later optimization:

- `CLERK_JWT_KEY` can be considered later for networkless token verification, but
  it is not required for the first implementation.

## 2. User Model And Schema Changes

Update the local user domain so it can link to Clerk:

- Add required `clerkUserId: string` to the `User` type.
- Add required unique `clerkUserId` field to the Mongoose schema.
- Add required `clerkUserId` to the Zod user input schema.
- Remove `password` from the `User` type, Mongoose schema, Zod schema, and user
  request bodies.
- Remove bcrypt password hashing code from the user service.
- Remove `bcrypt` and `@types/bcrypt` from dependencies once no imports remain.
- Keep application-specific user attributes such as `name` and `email` in the
  local MongoDB user object rather than storing them in Clerk.

Update user service behavior:

- Normalize `email` as it does today.
- Trim `clerkUserId` via schema/model validation.
- Return `409` on duplicate `clerkUserId`, using either the existing Mongo
  duplicate key handling or an explicit conflict message.

Update serialization expectations:

- User responses include `clerkUserId`.
- There is no `password` field to hide after the change.
- `_id` and `__v` remain hidden.

## 3. Authentication Infrastructure

Add Clerk middleware in `src/app.ts`:

- Import `clerkMiddleware` from `@clerk/express`.
- Register `app.use(clerkMiddleware())` after `express.json()` and before routers.

Add project-owned auth helpers, for example in `src/middleware/auth.ts` or
`src/auth/`:

- `requireAuthenticatedUser` Express middleware:
  - Calls `getAuth(req)`.
  - If `auth.isAuthenticated` is false, throws or returns `401`.
  - Finds the local user by `clerkUserId: auth.userId`.
  - If no local user exists, throws or returns `403`.
  - Attaches the local user id and Clerk user id to the request for controllers.
- Add a small Express request type augmentation if needed so TypeScript can see
  the attached auth context.

Recommended request context shape:

```ts
type AuthenticatedUserContext = {
  clerkUserId: string;
  userId: string;
};
```

Keep this helper local to the backend. Do not call Clerk from services; services
should receive the resolved local `userId`.

## 4. Order Schema And Service Changes

Update order input schema:

- Remove `userId` from `orderInputSchema`.
- Keep `products` validation unchanged.

Update order controller flow:

- Apply auth middleware to the orders router or to every order route.
- Read the authenticated local `userId` from request context.
- Pass that `userId` into order service functions.

Update order service signatures:

```ts
listOrders(userId: string)
createOrder(userId: string, input: OrderInput)
getOrder(userId: string, id: string)
updateOrder(userId: string, id: string, input: OrderInput)
deleteOrder(userId: string, id: string)
```

Update order service behavior:

- `listOrders` filters by `{ userId }`.
- `createOrder` uses the authenticated user id and no longer validates an input
  `userId`.
- `getOrder` queries by both `_id` and `userId`.
- `updateOrder` only updates a document matching both `_id` and `userId`.
- `deleteOrder` only deletes a document matching both `_id` and `userId`.
- Preserve product existence validation.
- Preserve server-side total calculation.
- Preserve populated `user` and `products[].product` response shape.

## 5. Routes

Update `src/orders/routes.ts`:

- Add the auth middleware to all order routes.
- Keep route paths unchanged:
  - `GET /orders`
  - `POST /orders`
  - `GET /orders/:id`
  - `PUT /orders/:id`
  - `DELETE /orders/:id`

Do not protect these routes in this feature:

- `/users`
- `/categories`
- `/products`
- `/health`
- `/docs`
- `/openapi.json`

## 6. Error Handling

Add missing HTTP helpers if useful:

- `unauthorized(message = "User not authenticated")` -> `401`
- `forbidden(message = "Authenticated user is not linked to a local user")` -> `403`

Keep the centralized error handler response format:

```json
{ "error": "..." }
```

Expected status behavior:

- Missing/invalid Clerk auth: `401`.
- Authenticated Clerk user without linked local user: `403`.
- Cross-user order access: `404`.
- Invalid ObjectId route param: `404`.
- Duplicate `clerkUserId`: `409`.

## 7. OpenAPI Updates

Update `src/openapi.ts`:

- Add `components.securitySchemes.bearerAuth`.
- Add `security: [{ bearerAuth: [] }]` to all order operations only.
- Add `401` and `403` error responses for order operations.
- Remove `userId` from the order request schema.
- Add `clerkUserId` to user request and response schemas.
- Remove `password` from user request schemas and examples.
- Keep order response schema unchanged unless serialization changes.

Verify `/openapi.json` still renders and `/docs` still loads.

## 8. Postman Collection Updates

Update `postman/ecommerce-api.postman_collection.json`:

- Add variables:
  - `clerkSessionToken`
  - `clerkUserId`
- Add Bearer auth to the Orders folder:

```json
{
  "type": "bearer",
  "bearer": [
    {
      "key": "token",
      "value": "{{clerkSessionToken}}",
      "type": "string"
    }
  ]
}
```

- Update Create User and Update User sample bodies to include required
  `clerkUserId`.
- Remove `password` from user sample bodies.
- Remove `userId` from Create Order and Update Order bodies.
- Add a short collection or request description explaining:
  - Paste a valid Clerk session JWT into `clerkSessionToken`.
  - Set `clerkUserId` to the matching Clerk user id.
  - Create/update a local user with that `clerkUserId`.
  - Then call protected order requests.

Keep the existing resource id variables for products, categories, users, and
orders where they are still useful.

## 9. README Updates

Update `README.md`:

- Mention Clerk in the overview.
- Remove bcrypt/password-hashing from the overview and examples.
- Add Clerk environment variables.
- Mark order endpoints as protected.
- Add an "Authentication" section:
  - Clerk validates session tokens.
  - Use `Authorization: Bearer <Clerk session JWT>` for `/orders`.
  - Local users are linked with `clerkUserId`.
- Update create order example to remove `userId`.
- Update Postman instructions for `clerkSessionToken` and `clerkUserId`.
- Remove authentication from "Out Of Scope".

## 10. Seed Data

Update seed data for the new user schema.

- Existing MongoDB data may be wiped; no migration is required.
- Seed users no longer include passwords.
- Seed users must include deterministic example `clerkUserId` values so seeded
  orders can continue to reference local users.
- Document that seeded `clerkUserId` values are placeholders unless they are
  replaced with real Clerk user ids from the developer's Clerk instance.
- Keep 2 users, 3 categories, 5 products, and 2 orders unless the implementation
  review chooses a smaller fixture.

Seed/reset behavior:

- The seed script may clear the configured database as it does today.
- It is acceptable for existing MongoDB data to be wiped during local development
  setup for this breaking auth/schema change.

## 11. Tests

Use Vitest and Supertest. Avoid live Clerk calls in tests.

Testing approach:

- Mock or wrap Clerk auth behind the project auth helper so tests can inject:
  - unauthenticated request
  - authenticated Clerk user with linked local user
  - authenticated Clerk user without linked local user

Required test scenarios:

- `GET /orders` without auth returns `401`.
- `POST /orders` without auth returns `401`.
- Authenticated Clerk user with no local `clerkUserId` match returns `403`.
- Authenticated linked user can create an order without `userId` in the body.
- Created order is owned by the linked local user.
- `GET /orders` returns only the authenticated user's orders.
- `GET /orders/:id` returns `404` for another user's order.
- `PUT /orders/:id` returns `404` for another user's order.
- `DELETE /orders/:id` returns `404` for another user's order.
- Updating an owned order recalculates totals.
- Product validation and quantity validation still return `400`.
- Duplicate `clerkUserId` returns `409`.
- User create/update no longer accept `password`.
- User responses include local profile fields and `clerkUserId`.
- User responses hide `_id` and `__v`.
- No tests should expect bcrypt hashing or password omission behavior because the
  password field is removed entirely.
- Seed/test helpers are updated to create users with `clerkUserId`.

Run before completion:

```bash
npm run typecheck
npm test
npm run build
```

## 12. Acceptance Criteria

The feature is complete when:

- The app requires Clerk auth for every `/orders` endpoint.
- An authenticated linked user can only access their own orders.
- Order create/update no longer accepts or trusts request-body `userId`.
- Existing product validation and total calculation still work.
- OpenAPI documents Bearer auth and the changed request bodies.
- Postman can exercise the feature with `clerkSessionToken` and `clerkUserId`.
- README explains Clerk setup, linked users, and protected order requests.
- Tests cover unauthenticated, unlinked, own-order, and cross-user behavior.
- Password handling and bcrypt dependencies are removed.
- Seed data matches the new user schema, and local MongoDB reset/wipe is allowed.
