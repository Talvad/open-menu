---
applyTo: "backend/template.yaml,backend/samconfig.toml"
---

# Infrastructure instructions (SAM / AWS)

These rules apply to the SAM template and deploy configuration. The
repository-wide `.github/copilot-instructions.md` also applies.

## Build layout

- Every function uses `CodeUri: src` and an entry point under `handlers/`. Keep all
  runtime dependencies, including esbuild, in `backend/src/package.json` so SAM can
  install and bundle them.
- Do not move the package files to `backend/` unless you also update every
  `CodeUri`/`EntryPoints` pair; otherwise `sam build` cannot find esbuild.

## Route and scope contract

API Gateway enforces auth before any Lambda runs, so the template must stay in lock
step with `backend/src/handlers/api.ts`.

For every private route:

```yaml
SomeRoute:
  Type: HttpApi
  Properties:
    ApiId: !Ref HttpApi
    Method: POST
    Path: '/shops/{shopId}/items'
    Auth:
      Authorizer: CognitoJwt
      AuthorizationScopes: [openmenu/shop.write]
```

- The `Method` + `Path` must produce the same `routeKey` used in the router map
  (`'POST /shops/{shopId}/items'`).
- Scopes:
  - `GET` on shop routes → `openmenu/shop.read`
  - `POST` / `PUT` / `DELETE` on shop routes → `openmenu/shop.write`
  - `/admin/*` → `openmenu/admin`
- Only `/public/*` may use `Auth: { Authorizer: NONE }`, and it must point at
  `PublicFunction`.
- The `CognitoJwt` authorizer validates the **access token** (signature, expiry,
  issuer, client/audience, and per-route scope). Do not change it to accept ID
  tokens.

## Cognito

- New users are auto-added to `owner` by post-confirmation; `admin` is manual.
- Scopes are injected by the V2 pre-token trigger; they are intentionally not an
  app-client resource server or allowed scope, so users cannot request them.
- `UserPoolTier: ESSENTIALS` is required for PreTokenGeneration V2. Do not lower it.
- Keep token validity aligned with `frontend/lib/auth/cookies.ts`:
  ID/access 60 minutes, refresh 30 days.
- Google is optional. It is only created when `GoogleClientId` is non-empty
  (`HasGoogle` condition). Redirect URIs must match `CallbackUrls` and the Cognito
  domain.

## Storage and media

- The media bucket stays private (all four public-access blocks on) and is served
  through CloudFront using Origin Access Control. Do not make it public.
- Browser uploads use presigned POST with CORS limited to `WebOrigins`.
- Object keys are UUID-based under `shops/{shopId}/`, so long cache lifetimes are
  safe. Keep `PriceClass_100`, compression, and the managed CachingOptimized policy
  unless there is a measured reason to change them.

## IAM

- Least privilege. Prefer SAM policy templates (`DynamoDBReadPolicy`,
  `DynamoDBCrudPolicy`) with the table resource.
- A wildcard is acceptable only where the template already documents it (Cognito
  pool ARN to avoid a circular dependency). Do not broaden permissions to make a
  change deploy.
- The API Lambda needs DynamoDB CRUD on the table and `s3:PutObject` under
  `${MediaBucket.Arn}/shops/*` only.

## Parameters, stages, and secrets

- `Stage` is `dev` or `prod`; production enables point-in-time recovery, deletion
  protection, and Cognito deletion protection.
- `samconfig.toml` holds the stack name, region, and non-secret deploy parameters.
  A Google OAuth client id is public and may be committed; **never** add passwords,
  client secrets, tokens, or other credentials to the file.
- `GoogleClientSecret` must remain a `NoEcho` parameter supplied at deploy time.
- `CallbackUrls`, `LogoutUrls`, and `WebOrigins` must include the deployed frontend
  origin (`APP_URL`) and `http://localhost:3000` for local development.
- Stack outputs feed `frontend/.env.local`:
  `ApiUrl` → `API_URL`, `CognitoDomain` → `COGNITO_DOMAIN`,
  `UserPoolId` → `COGNITO_USER_POOL_ID`,
  `UserPoolClientId` → `COGNITO_CLIENT_ID`, `MediaUrl` → `MEDIA_URL`.

## Operational safety

- Avoid replacing stateful resources (table, user pool, bucket) in place. Renaming a
  logical id or changing key schema can destroy data. Call it out explicitly.
- Keep `DeletionProtectionEnabled` / `PointInTimeRecovery` gated by `IsProd`.
- HTTP API throttling (burst 50, rate 25) exists; do not remove it without a plan.
- Lambda timeout is 10 s globally, 15 s for the API, 5 s for pre-token (Cognito's
  limit). Do not raise pre-token above 5 s.

## Validation

```bash
cd backend
sam validate          # template + cfn lint (enabled in samconfig.toml)
sam build
sam deploy --guided   # first deployment; review parameters and optionally save
sam deploy            # subsequent deployments (uses samconfig.toml)
```

After deploying, update the frontend environment from the stack outputs and verify
the public route, an authenticated route, and an admin route.
