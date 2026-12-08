---
description: "Review an Open Menu change against this project's invariants"
---

# Review an Open Menu change

Review the diff as a senior engineer who knows this repository. Report findings by
severity, with file/line references and concrete fixes. Do not rewrite code unless
asked; focus on correctness, security, and consistency.

## Checklist

### Authorization and tenancy

- Does every authenticated route have an `AuthorizationScopes` entry in
  `backend/template.yaml` and a matching key in `handlers/api.ts`?
- Is identity derived only from the verified access token (`getAuth`), never from
  the body/query/client?
- Does every shop-scoped handler call `requireShop` with the correct `write` flag?
- Are non-owned shops still 404 (not 403)?
- Are suspended shops still read-only for owners?
- Can a user gain `openmenu/admin` or other scopes without the pre-token trigger?
- Is the ID token kept out of API calls?

### Input and data integrity

- Is every external input validated with a Zod schema via `parseBody`?
- Are create/update schemas separate, and do updates avoid re-applying defaults?
- Are limits (`LIMITS`), reserved slugs, image types, and the `shops/{shopId}/`
  key prefix enforced server-side?
- Are prices rounded to 2 decimals and timestamps stored as UTC ISO strings?
- Are uniqueness/multi-record writes transactional?
- Does every mutation write an audit entry?
- Are conditional/transactional DynamoDB failures mapped to sensible 404/409s?

### Frontend

- Is `'use client'` limited to components that need it?
- Are Server Actions guarded with `requireSession`/`requireOwner`/`requireAdmin` and
  followed by `bustShopCache` on mutations?
- Is `lib/api.ts` kept server-only (not imported into a client component)?
- Are cached functions free of `cookies()`/`headers()`/session access?
- Are errors returned through `FormState`/`fail`, not thrown to the client?
- Are types, constants, and schemas mirrored with the backend?
- Does the UI match the existing Tailwind tokens/components and remain accessible?

### Public menu and caching

- Are only `APPROVED` shops, visible groups, and visible items exposed?
- Are scheduled specials and availability applied correctly at read time?
- Is `shop:{slug}` invalidated after approval, suspension, or menu edits?
- Are failures left uncached, with only genuine 404s given a short cache?
- Is SEO metadata/canonical/JSON-LD preserved for public pages?

### Infrastructure and secrets

- Are IAM policies still least privilege? Any new wildcard needs justification.
- Is the media bucket still private behind CloudFront/OAC?
- Were any secrets, tokens, account ids, or machine-specific values added?
- Are token lifetimes still aligned with `frontend/lib/auth/cookies.ts`?
- Could the change replace or delete a stateful resource (table, user pool, bucket)?

### Build and tests

- Does `cd frontend && pnpm lint && pnpm build` pass?
- Does `cd backend && sam validate && sam build` pass?
- Note that `backend/src` `npm run compile` and `npm test` are currently broken; do
  not report them as required passing checks.
- Is the change covered by a manual smoke test (owner, admin, public)?

## Output format

1. **Blocking** — security, data loss, auth bypass, broken build.
2. **Should fix** — correctness, consistency, missing audit/cache invalidation.
3. **Nice to have** — style, naming, docs.
4. **Verification** — commands run and flows checked.

If there are no findings in a category, say so briefly.
