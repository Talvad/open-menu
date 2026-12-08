# Open Menu

Open Menu is a multi-tenant digital-menu SaaS for restaurants, cafés, hotels,
grocery shops, and stores. Owners create a shop, build a menu, and share a fast,
SEO-friendly public page at `/{slug}`. Admins review submissions and keep the
marketplace healthy. Customers browse, search, build a quick estimate, and send it
to the shop on WhatsApp.

Live demo: <https://openmenu-ivory.vercel.app>

## Features

- One shop per owner, with a unique public slug (reserved slugs are blocked).
- Menu groups and items with prices, descriptions, tags, custom attributes,
  required variants, extras, images, visibility, and availability.
- Scheduled specials: temporary price, availability, or label for a date range,
  applied at read time in the shop's time zone.
- CSV upload and bulk item import (up to 49 items per request).
- Admin approval workflow: pending, approved, rejected, suspended; rejected shops
  can be resubmitted.
- Audit trail for every mutation, visible to admins.
- Presigned S3 uploads for logos and item images, served through CloudFront.
- Public menu with search, group navigation, a local cart, WhatsApp hand-off, and
  Schema.org structured data.
- Cognito authentication (email/password and optional Google), with API Gateway
  enforcing OAuth scopes on every private route.

## Architecture

```
Browser
  │
  ├─ Next.js 16 (Vercel) ─────────────────────────────────────────────┐
  │    App Router · Server Components · Server Actions · PPR          │
  │    httpOnly cookies: om_id / om_access / om_refresh               │
  │    proxy.ts refreshes tokens                                     │
  │                                                                  │
  │    server-side fetch with Bearer access token                    │
  ▼                                                                  │
API Gateway HTTP API ── Cognito JWT authorizer (scopes) ── Lambda ────┤
  │                                                        │         │
  │ public: GET /public/shops/{slug}                       │         │
  │ private: /me, /shops/…, /admin/…                       │         │
  │                                                        ▼         │
  │                                              DynamoDB single table
  │                                                        │         │
  │                                              S3 (private) ── CloudFront
  │                                                                  │
  └──────────────────────────────────────────────────────────────────┘
```

- **Frontend** — `frontend/`: Next.js 16.4.6, React 19, TypeScript, Tailwind CSS 4,
  pnpm, Cache Components + Partial Prerendering.
- **Backend** — `backend/`: AWS SAM, TypeScript Lambdas (`nodejs24.x`), one router
  Lambda for private routes and one public Lambda. DynamoDB, Cognito, S3, and
  CloudFront are declared in `backend/template.yaml`.
- **Auth** — Cognito Hosted UI, Authorization Code + PKCE. The pre-token Lambda
  turns group membership into access-token scopes; API Gateway enforces the scope
  per route, and the Lambda re-checks it.

## Repository layout

```
frontend/                 Next.js app
  app/                    routes: landing, demo, /{slug}, auth, dashboard, admin
  actions/                Server Actions
  components/             shared and UI components
  lib/                    api, auth, cache, seo, types, constants, schemas
  proxy.ts                token refresh + anonymous redirects
backend/                  AWS SAM app
  template.yaml           all infrastructure
  samconfig.toml          deploy defaults
  src/handlers/           Lambda entry points and API router
  src/routes/             shops, menu, admin, uploads
  src/lib/                auth, db, schemas, constants, http, mappers, types
.github/                  Copilot instructions and prompts
```

## Prerequisites

- Node.js 20+ and **pnpm 10** (`corepack enable` is the easiest way to get pnpm).
- AWS SAM CLI and AWS credentials for deployment.
- Docker if you want `sam local start-api`.
- An AWS account with permission to create DynamoDB, Cognito, S3, CloudFront,
  Lambda, IAM, and API Gateway resources.

## Local development

### 1. Deploy the backend (or reuse an existing stack)

```bash
cd backend
sam validate
sam build
sam deploy --guided
```

`samconfig.toml` sets the stack name (`openmenu-backend`), region (`ap-south-1`),
and the non-secret `dev` deploy parameters. During the guided deploy, confirm a
globally unique `CognitoDomainPrefix`, your callback/logout URLs, and optionally a
Google OAuth client id/secret. Leave Google empty to disable "Continue with Google";
never commit the client secret.

The stack outputs map to the frontend environment:

| Output              | Frontend variable      |
| ------------------- | ---------------------- |
| `ApiUrl`            | `API_URL`              |
| `CognitoDomain`     | `COGNITO_DOMAIN`       |
| `UserPoolId`        | `COGNITO_USER_POOL_ID` |
| `UserPoolClientId`  | `COGNITO_CLIENT_ID`    |
| `MediaUrl`          | `MEDIA_URL`            |

For local development the Cognito callback must include
`http://localhost:3000/auth/callback` and the logout URL must include
`http://localhost:3000` (the defaults already do).

### 2. Configure and run the frontend

Create `frontend/.env.local`:

```dotenv
APP_URL=http://localhost:3000
API_URL=https://<api-id>.execute-api.<region>.amazonaws.com
COGNITO_DOMAIN=https://<prefix>.auth.<region>.amazoncognito.com
COGNITO_CLIENT_ID=<user-pool-client-id>
COGNITO_USER_POOL_ID=<region>_<pool-id>
MEDIA_URL=https://<cloudfront-domain>
```

`MEDIA_URL` is used by `next.config.ts` to allow the CloudFront host for
`next/image`; image URLs themselves are returned by the API.

```bash
cd frontend
pnpm install
pnpm dev
```

Open <http://localhost:3000>. Sign up, then you will be redirected to the dashboard.

### 3. Create an admin

Users who confirm an email/password sign-up are added to the `owner` group by the
post-confirmation trigger. Everyone without the `openmenu/admin` scope is treated as
an owner, so federated sign-ins still work. To make
someone an admin, add them manually in the Cognito console (or CLI) to the `admin`
group of the `openmenu-<stage>` user pool. The pre-token Lambda grants the
`openmenu/admin` scope on the next token issuance, so sign out and back in.

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `APP_URL` | No | Frontend origin used for OAuth redirects and runtime URLs. Defaults to `http://localhost:3000`. SEO falls back to the Vercel production host when unset. |
| `API_URL` | Yes | API Gateway base URL. |
| `COGNITO_DOMAIN` | Yes | Hosted UI domain, e.g. `https://openmenu.auth.ap-south-1.amazoncognito.com`. |
| `COGNITO_CLIENT_ID` | Yes | App client id (public client, PKCE). |
| `COGNITO_USER_POOL_ID` | Yes | User pool id, e.g. `ap-south-1_abc123`. |
| `MEDIA_URL` | No | CloudFront media origin. `next.config.ts` uses it to allow the host for `next/image`; image URLs come from the API. |
| `NEXT_PUBLIC_WEB_VITALS_ENDPOINT` | No | Optional JSON `POST` endpoint for production Web Vitals. |
| `VERCEL_PROJECT_PRODUCTION_URL` | No | Vercel-provided production host used by `lib/seo.ts`. |

Never commit real `.env` files. `frontend/.env*` is gitignored.

## Data model

DynamoDB single table, on-demand. `GSI1` indexes shops by status for the admin queue.

| Entity | PK | SK |
| --- | --- | --- |
| Shop | `SHOP#<shopId>` | `META` |
| Group | `SHOP#<shopId>` | `GROUP#<groupId>` |
| Item | `SHOP#<shopId>` | `ITEM#<itemId>` |
| Audit | `SHOP#<shopId>` | `AUDIT#<iso>#<random>` |
| Slug lock | `SLUG#<slug>` | `META` |
| Owner → shop | `OWNER#<sub>` | `SHOP` |
| Owner profile | `OWNER#<sub>` | `PROFILE` |

Shop status: `PENDING` → `APPROVED` or `REJECTED`; an approved shop can later be
`SUSPENDED`. Only `APPROVED` shops are publicly readable, and suspended shops are
read-only for their owners.

## API

Public, no auth:

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/public/shops/{slug}` | Approved, visible menu with schedule specials applied |

Authenticated with `openmenu/shop.read` (GET) or `openmenu/shop.write` (writes):

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/me` | Current user and owned shop |
| `POST` | `/shops` | Create shop (one per owner, `PENDING`) |
| `GET` | `/shops/{shopId}` | Shop details |
| `PUT` | `/shops/{shopId}` | Update shop details/logo |
| `POST` | `/shops/{shopId}/submit` | Resubmit a rejected shop |
| `GET` | `/shops/{shopId}/menu` | Full menu (includes hidden) |
| `POST` | `/shops/{shopId}/groups` | Create group |
| `PUT` | `/shops/{shopId}/groups/{groupId}` | Update group |
| `DELETE` | `/shops/{shopId}/groups/{groupId}` | Delete group and its items |
| `POST` | `/shops/{shopId}/items` | Create item |
| `POST` | `/shops/{shopId}/items/import` | Bulk import items |
| `PUT` | `/shops/{shopId}/items/{itemId}` | Update item |
| `DELETE` | `/shops/{shopId}/items/{itemId}` | Delete item |
| `POST` | `/shops/{shopId}/upload-url` | Presigned S3 POST for an image |

Admin (`openmenu/admin`):

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/admin/shops?status=…` | List shops by status (`ALL` for all) |
| `POST` | `/admin/shops/{shopId}/status` | Approve/reject/suspend |
| `GET` | `/admin/shops/{shopId}/audit` | Last 50 audit entries |

## Scripts

Frontend:

```bash
pnpm dev
pnpm build
pnpm start
pnpm lint
```

Backend:

```bash
sam validate
sam build
sam deploy --guided   # first deployment; review parameters and optionally save
sam deploy            # subsequent deployments (uses samconfig.toml)
sam local start-api

cd src
npm test
```

## Validation notes

- Frontend checks: `pnpm lint && pnpm build`.
- Backend checks: `sam validate && sam build` (`samconfig.toml` enables template
  linting).
- Backend tests: `cd backend/src && npm test` (TypeScript type-check + Jest). Tests
  are unit tests for validation, scopes, pre-token claims, and pure helpers; they do
  not call AWS.
- Next.js 16 differs from older documentation. The auto-generated
  `frontend/AGENTS.md` points to `frontend/node_modules/next/dist/docs/`; consult it
  before changing framework-level code.
- Set `MEDIA_URL` in every deployment so `next.config.ts` allows the CloudFront host
  for `next/image`. Without it, a `**.cloudfront.net` fallback is used.

## Security notes

- Access tokens (not ID tokens) are sent to the API. Tokens live in httpOnly cookies
  and are never exposed to browser JavaScript.
- API Gateway validates the token and per-route scope; Lambdas re-check the scope and
  shop ownership.
- The media bucket is private behind CloudFront with Origin Access Control.
- Upload keys must live under `shops/{shopId}/`; only JPEG, PNG, and WebP up to 3 MB
  are accepted.
- Do not commit secrets. The Google client secret is a `NoEcho` SAM parameter.

## Contributing

Read `.github/copilot-instructions.md` for the full architecture and conventions.
Path-specific guidance lives in `.github/instructions/`, and reusable prompts in
`.github/prompts/`.
