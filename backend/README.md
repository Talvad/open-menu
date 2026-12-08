# Open Menu — backend

Serverless backend for Open Menu, built with AWS SAM and TypeScript. It provides
the private owner/admin API and the public menu endpoint.

See the [root README](../README.md) for the product overview, local setup, and
environment variables. For coding conventions, see
[`.github/copilot-instructions.md`](../.github/copilot-instructions.md) and
[`.github/instructions/backend.instructions.md`](../.github/instructions/backend.instructions.md).

## Stack

- AWS Lambda (`nodejs24.x`), bundled with esbuild via SAM.
- API Gateway HTTP API with a Cognito JWT authorizer.
- DynamoDB single table (on-demand) plus a status GSI.
- Cognito user pool, hosted UI, pre-signup / post-confirmation / pre-token triggers.
- Private S3 bucket for uploads, served through CloudFront with OAC.

## Layout

```
template.yaml        infrastructure: table, Cognito, S3/CloudFront, routes
samconfig.toml       deploy defaults (stack openmenu-backend, ap-south-1)
src/
  handlers/          Lambda entry points; api.ts routes private requests
  routes/            shops, menu, admin, uploads
  lib/               auth, db, schemas, constants, http, mappers, types
  *.test.ts          Jest tests (co-located with the code under test)
```

## Commands

```bash
# From backend/
sam validate            # template + lint (enabled in samconfig.toml)
sam build
sam deploy --guided     # first deployment; review parameters and optionally save
sam deploy              # subsequent deployments (uses samconfig.toml)
sam local start-api     # requires Docker

# From backend/src/
npm install
npm run compile         # tsc --noEmit type-check
npm test                # type-check + Jest
npm run unit            # Jest only
```

## Authorization

- API Gateway validates the Cognito **access token** and the route's scope.
- `handlers/api.ts` re-checks the scope and dispatches by `routeKey`.
- `requireShop` is the single ownership check; other owners' shops return 404.
- Scopes (`openmenu/shop.read`, `openmenu/shop.write`, `openmenu/admin`) are granted
  by `handlers/pre-token.ts` from Cognito group membership.

Every private endpoint must be registered in the handler, the router map in
`handlers/api.ts`, and `template.yaml` with the same route key and scope.

## Tests

Jest + ts-jest. Tests live next to the code (`lib/*.test.ts`,
`handlers/*.test.ts`) and cover pure helpers, validation, and the pre-token scope
logic. They do not call AWS.

`npm run compile` type-checks the application; test files are excluded from that
check and compiled separately by ts-jest using `tsconfig.test.json`.
