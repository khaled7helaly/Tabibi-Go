<!--
Backlog: features we decided NOT to build in the 12-day scope (phase 2).
Do not implement or install anything for these until Khaled asks.
-->

# Admin API backlog (phase 2)

These are postponed on purpose. They are written here so they are not lost.

## Security
- Two-factor for EVERY admin (ADR-025). Today it is required for owner and super-admin, optional for admin
  (MFA.requiredRoles in src/utils/constants.js)
- A QR code image from the API (no qrcode library): the API returns the otpauth:// link and the key, and the
  frontend draws the QR or the key is typed into the app. (2FA itself is built: TOTP + recovery codes, node:crypto)
- Argon2id (we keep bcryptjs, cost 12)
- A separate Owner collection, model, token or secret (we use one Staff collection + the rank rule + the unique owner index)
- zod / joi / express-validator (we use `pick` + Mongoose validators)
- express-mongo-sanitize / xss-clean / hpp (`sanitizeFilter` + `typeof` checks cover it)

## Auth flows
- Session limits read from config.env (ADR-028 says configurable). Today they live in SESSION_POLICY in
  src/utils/constants.js, one table for all roles
- Password reset by email
- Forced password change flow

## Provider review
- MongoDB transactions (need Atlas or a replica set), so a document decision and an application approval
  made in the same millisecond by two staff can never cross. Today each record is protected on its own (409).
- Notifying the provider (email / SMS / push) when an application or document is decided

## Deployment
- The admin web must reach the API on the same site (same domain, or a proxy / rewrite such as Vercel rewrites),
  because the refresh cookie is SameSite=Strict. A frontend on one site calling an API on another will not get it.

## Tooling
- TypeScript
- Jest / Vitest / Supertest or any test files
- Docker, CI

## Out of scope
- Any change outside `apps/admin/api`
