# Clerk Authentication Design

Date: 2026-05-18

## Summary

Add Clerk authentication to the existing backend-only eCommerce API and protect the
orders endpoints first. There is no frontend in scope for this change.

Authenticated Clerk users should only be able to see and mutate their own orders.
The current MongoDB `User` model remains the customer profile used by orders, and
Clerk becomes the authentication provider that proves which user is making the
request.

## Goals

- Use Clerk as the third-party authentication provider.
- Protect every `/orders` endpoint.
- Return only the authenticated user's orders from `GET /orders`.
- Allow reads, updates, and deletes only for orders owned by the authenticated user.
- Derive order ownership from authentication rather than trusting `userId` in an
  order request body.
- Keep all non-order endpoints public for now.
- Update Postman and documentation so the protected endpoints can be tested without
  a frontend.

## Non-Goals

- No frontend or Clerk frontend SDK integration.
- No admin role or staff order management.
- No role-based authorization beyond "current user owns this order."
- No migration of existing passwords into Clerk; existing MongoDB data may be
  wiped as part of this schema/auth transition.
- No webhook-based Clerk user sync in this first authentication step.
- No payments, shipping, inventory, or deployment changes.

## Current State

The backend is an Express, TypeScript, Mongoose API with resource modules for
users, categories, products, and orders.

Important current behavior:

- `Order.userId` is a MongoDB ObjectId reference to `User`.
- `POST /orders` and `PUT /orders/:id` currently accept `userId` in the JSON body.
- `GET /orders` currently returns all orders.
- `GET /orders/:id`, `PUT /orders/:id`, and `DELETE /orders/:id` are not owner
  scoped.
- Users are local Mongo records with `name`, `email`, and hashed `password`.
  After this feature, passwords are removed from the local user model because
  Clerk owns credentials and session authentication.
- Authentication was explicitly out of scope in the original v1 design.

## Clerk Integration

Use the Clerk Express SDK:

- Install `@clerk/express`.
- Configure `CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` in `.env`.
- Add `clerkMiddleware()` globally before the application routers.
- Use `getAuth(req)` inside a project-owned API middleware/helper to enforce JSON
  API authentication.

Do not use Clerk's `requireAuth()` for these API routes. Clerk documents
`requireAuth()` as redirect-oriented, while `getAuth()` is suitable for API routes
that need explicit `401` JSON responses.

Official references:

- Clerk Express quickstart:
  https://clerk.com/docs/expressjs/getting-started/quickstart
- Clerk `getAuth()` reference:
  https://clerk.com/docs/reference/express/get-auth
- Clerk authenticated request guidance:
  https://clerk.com/docs/guides/development/making-requests

## Identity Mapping

Chosen approach: add a local `clerkUserId` field to MongoDB users and remove
local password handling.

The local `User` document remains the domain customer/profile record. Clerk only
provides authentication identity. Application-specific user attributes beyond
what is needed for authentication, such as `name` and `email`, stay in MongoDB on
the local user object.

Clerk user ids are stored on the local user record so authenticated requests can
resolve:

```text
Clerk session token -> Clerk user id -> local User.clerkUserId -> local User._id
```

### User Model Change

Target local user fields:

```text
name: string
email: string
clerkUserId: string
```

Rules:

- Remove `password` from the user model, schemas, services, tests, seed data,
  OpenAPI, Postman, and README examples.
- Remove bcrypt password hashing code.
- Remove `bcrypt` and `@types/bcrypt` dependencies once no code needs them.
- `clerkUserId` is required for users that will own authenticated orders.
- `clerkUserId` is unique.
- Trimmed string.
- Returned in user responses unless there is a later privacy requirement to hide
  it.
- Existing MongoDB data can be wiped instead of migrated.

### User API Change

Update user create/update request bodies:

```json
{
  "name": "Alice Chen",
  "email": "alice@example.com",
  "clerkUserId": "user_..."
}
```

This supports a manual linking workflow from Postman:

1. Create or identify a Clerk user in the Clerk Dashboard.
2. Copy that user's Clerk user id.
3. Create or update a local Mongo user with `clerkUserId`.
4. Use a Clerk session JWT for that same Clerk user when calling `/orders`.

## Orders API Behavior

All `/orders` endpoints require authentication.

### `GET /orders`

Before:

- Returned all orders.

After:

- Requires a valid Clerk session.
- Resolves the local user from `clerkUserId`.
- Returns only orders where `Order.userId` equals the resolved local user id.

### `POST /orders`

Before:

- Accepted `userId` in the request body.

After:

- Requires a valid Clerk session.
- Does not accept `userId` in the order body.
- Sets `Order.userId` from the authenticated user's linked local user.
- Still validates products and calculates total from current product prices.

New request body:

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

### `GET /orders/:id`

After:

- Requires a valid Clerk session.
- Looks up the order by both order id and the authenticated local user id.
- Returns `404` if the order does not exist or belongs to another user.

### `PUT /orders/:id`

After:

- Requires a valid Clerk session.
- Does not accept `userId` in the order body.
- Updates only if the order belongs to the authenticated local user.
- Returns `404` if the order does not exist or belongs to another user.
- Recalculates total from current product prices.

### `DELETE /orders/:id`

After:

- Requires a valid Clerk session.
- Deletes only if the order belongs to the authenticated local user.
- Returns `404` if the order does not exist or belongs to another user.

## Error Behavior

Use the existing `{ "error": "..." }` response shape.

| Scenario                                          | Status | Response                                                          |
| ------------------------------------------------- | ------ | ----------------------------------------------------------------- |
| Missing, invalid, or expired Clerk session token  | `401`  | `{ "error": "User not authenticated" }`                           |
| Authenticated Clerk user has no linked local user | `403`  | `{ "error": "Authenticated user is not linked to a local user" }` |
| Order id is invalid or not found for current user | `404`  | `{ "error": "Resource not found" }`                               |
| Product id is invalid or missing                  | `400`  | existing validation/business error                                |
| Order quantity/body validation fails              | `400`  | existing validation error                                         |
| Duplicate `email` or duplicate `clerkUserId`      | `409`  | conflict error                                                    |

Use `404` rather than `403` when an order belongs to another user. This avoids
revealing that another user's order exists.

## OpenAPI Documentation

Update `src/openapi.ts` during implementation:

- Add a Bearer auth security scheme, for example `bearerAuth`.
- Mark only `/orders` operations with the Bearer security requirement.
- Add `401` and `403` responses to order operations.
- Update order request schema to remove `userId`.
- Add `clerkUserId` to user request and response schemas.
- Remove `password` from user request schemas and examples.
- Keep `/users`, `/categories`, `/products`, `/health`, `/docs`, and
  `/openapi.json` public.

## Postman Design

Update `postman/ecommerce-api.postman_collection.json` during implementation:

- Add collection variable `clerkSessionToken`.
- Add collection variable `clerkUserId`.
- Configure Orders folder requests with Bearer auth:

```text
Authorization: Bearer {{clerkSessionToken}}
```

- Add or update a user setup request that can create a local linked user using
  `{{clerkUserId}}`.
- Remove `password` from user setup bodies.
- Remove `userId` from order create/update request bodies.
- Keep existing `userId` variable if it is still useful for public user workflows,
  but do not use it for order ownership.
- Add one unauthenticated order request example or document how to clear
  `clerkSessionToken` to verify `401`.

Because there is no frontend, Postman will not automatically obtain a Clerk
session token. The README should explain that the developer must paste a valid
Clerk session JWT into `clerkSessionToken`. Clerk documents cross-origin/API
requests as using `Authorization: Bearer <session_token>`.

## README Updates

Update `README.md` during implementation:

- Add Clerk to the project overview.
- Add `CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` to the environment section.
- Explain that `/orders` endpoints require `Authorization: Bearer <Clerk session JWT>`.
- Explain the local user linking workflow with `clerkUserId`.
- Update the create order example to remove `userId`.
- Update user examples to remove `password`.
- Remove bcrypt/password-hashing references.
- Update the endpoint list to mark orders as protected.
- Update Postman instructions with `clerkSessionToken` and `clerkUserId`.
- Remove authentication from the out-of-scope list.

## Security Considerations

- Never trust `userId` from request bodies for protected order ownership.
- Never store local passwords for Clerk-authenticated users.
- Do not log Clerk session tokens.
- Keep Clerk secret keys in `.env`; do not commit real keys.
- Return `404` for cross-user order access.
- Keep admin/system order access out of scope until an explicit role model exists.

## Review Notes

The main decisions already selected for this design are:

- Identity mapping: add `clerkUserId` to local users.
- Order scope: all order reads and writes are authenticated and owner-scoped.
- Postman auth: use a `clerkSessionToken` Bearer token variable.
- Local user linking: manual required `clerkUserId` field on user create/update.
- User credentials: remove local password storage and bcrypt because Clerk owns
  authentication.
- User profile data: keep app-specific user attributes in MongoDB, not Clerk.
- Data reset: existing MongoDB data may be wiped; no migration is required.
