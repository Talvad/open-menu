---
description: "Add a new authenticated Open Menu API endpoint end to end"
---

# Add an authenticated API endpoint

Use this checklist to add or change an authenticated endpoint in Open Menu. Do not
skip the infrastructure or frontend steps; an endpoint is only complete when the
template, router, handler, and caller agree.

## Inputs

Ask for or infer:

- the resource and action (e.g. "archive an item"),
- the HTTP method and path,
- the scope: `openmenu/shop.read`, `openmenu/shop.write`, or `openmenu/admin`,
- who may call it (owner of the shop, admin, or both),
- request and response shapes.

## Steps

1. **Schema** — add or extend a Zod schema in `backend/src/lib/schemas.ts`.
   - Keep create and update schemas separate.
   - Enforce limits from `backend/src/lib/constants.ts`.
   - Export inferred types if useful.

2. **Handler** — implement it in the appropriate `backend/src/routes/*.ts`.
   - Type it as `Handler`; use `pathParam`, `parseBody`, `ok`/`created`.
   - Call `requireShop(auth, shopId, { write: true })` for writes.
   - Validate cross-entity references (e.g. group exists, image key prefix).
   - Call `audit(...)` for every mutation.
   - Use `keys`, `queryAll`/`listByPrefix`, `buildUpdate`, and transactions where
     uniqueness or multi-record consistency matters.
   - Throw `HttpError` for expected failures; map DynamoDB conditional/transaction
     failures to 404/409.
   - Return API shapes through `lib/mappers.ts`, not raw records.

3. **Router** — register the exact route key in `backend/src/handlers/api.ts`.
   - The key must be `"METHOD /path/{param}"`, matching the template.

4. **Template** — add the event in `backend/template.yaml`.
   - Use `Authorizer: CognitoJwt` and the correct `AuthorizationScopes`.
   - Only `/public/*` may use `Authorizer: NONE`.
   - If a new scope is needed, update `backend/src/lib/constants.ts`,
     `frontend/lib/constants.ts`, and `backend/src/handlers/pre-token.ts`.

5. **Shared types/constants** — update both `backend/src/lib/types.ts` and
   `frontend/lib/types.ts` if the response changes. Keep constants in sync.

6. **Frontend caller** — if the UI needs it:
   - add a helper to `frontend/lib/api.ts` for reads, or
   - add/update a Server Action in `frontend/actions/*.ts` for writes,
   - call `bustShopCache(shopId)` after mutations,
   - use `useActionState` and existing UI components in client forms.

7. **Cache** — if the change affects the public menu, confirm
   `bustShopCache` invalidates `shop:{slug}`. Never read cookies/headers inside a
   `'use cache'` function.

8. **Validate**:

   ```bash
   cd backend && sam validate && sam build
   cd ../frontend && pnpm lint && pnpm build
   ```

   Smoke-test the owner flow, the admin flow, and the public menu if applicable.

## Guardrails

- Never trust `ownerSub`, `role`, prices, or limits from the client.
- Do not expose other owners' shops; use 404 for non-owned ids.
- Do not return raw DynamoDB items or AWS error messages.
- Do not add a new Lambda unless the endpoint is public or has a genuinely different
  runtime/trigger; the default is the router Lambda.
