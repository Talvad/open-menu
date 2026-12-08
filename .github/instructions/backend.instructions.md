---
applyTo: "backend/src/**/*.ts"
---

# Backend instructions (AWS SAM + Lambda)

These rules apply to `backend/src/**`. The repository-wide
`.github/copilot-instructions.md` also applies.

## Runtime and build

- AWS SAM, TypeScript, Lambda `nodejs24.x`, x86_64, esbuild bundling.
- Dependencies are managed with npm from `backend/src/` (`package-lock.json`).
- Every function uses `CodeUri: src` with entry points under `handlers/*.ts`. Keep
  runtime dependencies (including esbuild) in `backend/src/package.json`; SAM
  installs them during `sam build`.
- `template.yaml` at `backend/` is the deployment source of truth.
- Do **not** add a second router, a framework (Express/Fastify), or a new ORM. The
  app is a small set of Lambda handlers over the AWS SDK v3.

## Adding or changing an endpoint

Every private endpoint must exist in all three places, with exactly matching route
keys:

1. **Handler** in `routes/<resource>.ts`, typed as `Handler`
   (`(ctx: Ctx) => Promise<Result>`), importing helpers from `lib/`.
2. **Router entry** in `handlers/api.ts` → `routes` map, e.g.
   `'POST /shops/{shopId}/items': createItem`. Keys must match API Gateway's
   `routeKey` byte-for-byte.
3. **SAM event** in `backend/template.yaml` with the same method/path and an
   `AuthorizationScopes` entry.

Public endpoints are the exception: they get their own Lambda (see
`handlers/public.ts`) and `Auth: { Authorizer: NONE }`.

## Authorization (never bypass)

- `handlers/api.ts` calls `getAuth(event)` and `assertScope(auth, event.routeKey)`
  before dispatching. API Gateway has already checked the same scope; this is
  defence in depth.
- `getAuth` accepts **access tokens only** (`token_use === 'access'`). Never accept
  an ID token.
- `requireShop(auth, shopId, { write: true })` is the only ownership check. It:
  - lets admins access any shop,
  - lets owners access only their own shop,
  - returns 404 for other owners' shops (do not reveal existence),
  - blocks owner writes on `SUSPENDED` shops.
- Never take `ownerSub`, `ownerEmail`, or `role` from the request body. Derive them
  from the verified token.
- Admins cannot own shops (`POST /shops` rejects them).

## Input validation

- Use `parseBody(event, schema)` with a Zod schema from `lib/schemas.ts`.
- Keep create and update schemas separate. Updates must not re-apply defaults or
  silently overwrite unrelated fields.
- Validate path parameters with `pathParam(event, name)`; validate ids where they
  are used as keys (shop ids are UUIDs).
- Enforce limits from `lib/constants.ts` server-side:
  50 groups/shop, 500 items/shop, 49 items/import, 8 tags/item, 10 attributes/item,
  3 MB images.
- Normalise duplicate item names with `NFKC`, trim, and lowercase before comparing.

## DynamoDB

- Single table, on-demand. Use `keys` from `lib/db.ts`; every record has `entity`.
- Use `queryAll` (bounded pagination) and `listByPrefix`, not raw scans.
- Build partial updates with `buildUpdate`; it skips `undefined` values and throws if
  no field remains, so always include `updatedAt`.
- Use `TransactWriteCommand` when consistency matters:
  - creating a shop: slug lock + owner lock + shop record,
  - importing items: group condition checks + item writes + audit entry,
  - any future uniqueness rule.
- Translate `TransactionCanceledException` / `ConditionalCheckFailedException` into
  meaningful `HttpError`s (409/404), not raw AWS errors.
- Deleting a group deletes its items (batch writes in chunks of 25).

## Audit

Every mutation must write an audit entry via
`audit(auth, shopId, ACTION, summary)`. Actions are upper snake case
(`SHOP_CREATED`, `ITEM_UPDATED`, `STATUS_CHANGED`, …). The admin audit view returns
the newest 50 entries.

## Media uploads

- `POST /shops/{shopId}/upload-url` calls `createPresignedPost` with:
  - a key under `shops/{shopId}/<uuid>.<ext>`,
  - `content-length-range` up to 3 MB,
  - an exact `Content-Type` condition.
- Allowed types come from `IMAGE_TYPES` (jpeg/png/webp).
- When accepting an `imageKey` or `logoKey`, reject keys that do not start with
  `shops/{shopId}/`. This is enforced in `routes/menu.ts` and `routes/shops.ts`.

## Data shapes and formatting

- Map records to API shapes through `lib/mappers.ts`; do not return raw DynamoDB
  items.
- Prices are numbers rounded to 2 decimals (`round2`).
- Timestamps are UTC ISO strings (`new Date().toISOString()`); shop `timeZone` is an
  IANA name validated by Zod.
- Public responses only expose approved shops and visible groups/items. Scheduled
  specials are applied at read time and `nextTransitionInSeconds` is returned when a
  transition is coming.

## Errors and logging

- Throw `HttpError(status, message)` for expected failures. `errorResponse` converts
  it to `{ message }` JSON.
- Unexpected errors log server-side and return a generic 500; never leak stack
  traces, AWS error text, table names, or other shops' data.
- Cognito triggers must never throw in a way that blocks sign-in. The post-
  confirmation handler logs and continues; keep that behaviour.

## Commands and validation

```bash
cd backend
sam validate          # template + cfn lint (enabled in samconfig.toml)
sam build
sam deploy
sam local start-api   # requires Docker
```

Testing:

- `cd backend/src && npm test` runs the TypeScript type-check and then Jest.
- Tests are co-located (`*.test.ts`) and use `tsconfig.test.json`; the production
  `tsconfig.json` excludes them.
- They are unit tests for pure logic (validation, scopes, pre-token claims, DB
  update expressions). They never call AWS. There is no integration/e2e suite.
- `samconfig.toml` contains the non-secret deploy parameters for the `dev` stack.
  Never add the Google client secret or any other credential.

Before finishing, confirm the route is registered in `template.yaml`, the router,
and the handler, and that any new scope is granted by `handlers/pre-token.ts`.
