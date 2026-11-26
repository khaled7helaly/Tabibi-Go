# Deploying the Admin API (Atlas + Render + Vercel)

For someone who has never deployed it. You do the clicking; nothing here needs a code change. Variable NAMES come
from `apps/admin/api/config.env.example`; the values are yours and never go into git.

## 1. MongoDB Atlas (the database)

1. Create one cluster and ONE database (for example `tabibi`) for both APIs: they share the collections of
   `docs/database/SCHEMA.md`.
2. Database Access: create one database user per API with its own custom role (`docs/database/ATLAS-HARDENING.md`).
   While testing you may start with one user, but never use the Atlas owner login in an app.
3. Network Access: add the outbound IP addresses of the Render service (Render shows them in the service settings).
   `0.0.0.0/0` is allowed only while testing: remove it afterwards.
4. Connect > Drivers: copy the connection string (`mongodb+srv://<user>:<password>@.../tabibi?retryWrites=true&w=majority`).
   It goes in the variable `MONGO_URI`.
5. Transactions (approvals, identity decisions, service approvals and revokes, top-ups, adjustments) work on Atlas
   because every Atlas cluster is a replica set. On a standalone local MongoDB those routes answer 500 and the server
   log says `MongoDB transactions need Atlas or a replica set (see docs/DEPLOY-ADMIN.md)`. For a local replica set:
   in `mongod.cfg` add `replication: { replSetName: rs0 }`, restart the MongoDB service, run `rs.initiate()` once in
   mongosh, and add `?replicaSet=rs0` to your local `MONGO_URI`.

## 2. Render (the Admin API)

1. New > Web Service > connect the GitHub repository.
2. Root directory: `apps/admin/api`. Runtime: Node. Build command: `npm ci` (package-lock.json is tracked).
   Start command: `npm start` (runs `node src/server.js`). Node version: 22 (`engines` in package.json).
3. Health check path: `/api/v1/health` (answers `database: connected` and `schemaVersion`).
4. Environment variables (Render > Environment). Secrets are marked with (secret):

| Name | What it is |
|---|---|
| NODE_ENV | `production` (error details hidden, `__Host-` secure cookie, fake seeds refuse to run) |
| PORT | leave it to Render (it sets it), or 3000 |
| MONGO_URI | (secret) the Atlas connection string of the Admin API user |
| JWT_SECRET | (secret) at least 32 random characters |
| MFA_ENCRYPTION_KEY | (secret) 32 random bytes in base64. Changing it makes every saved two-factor secret unreadable |
| CORS_ORIGINS | the Vercel web origin(s), comma separated, no trailing slash |
| TRUST_PROXY | `1` (Render sits in front of the app; rate limits need the real IP) |
| RATE_LIMIT_GLOBAL_MAX | optional: requests per IP per 10 minutes (default 300). Raise it (for example 2000) if staff share an office IP |
| MONGO_AUTO_INDEX | optional: `false` when the indexes are created with `npm run db:indexes` (ATLAS-HARDENING.md option b) |
| OWNER_NAME, OWNER_EMAIL | only for the first `npm run seed` (section 4) |

5. Free plan: the service sleeps after a while without requests. Before a demo open `/api/v1/health` once and wait
   for it, or ping it with an external uptime monitor every 10 minutes.

## 3. Vercel (the Admin web, built later)

The refresh cookie is `SameSite=Strict`: the browser sends it only to the same site. So the web calls `/api/...` on
its OWN origin and Vercel forwards it to Render. With the API on a different domain the browser would treat the
cookie as third-party and never send it: every refresh would fail and staff would be logged out every 5 minutes.

Put this in `apps/admin/web/vercel.json` when the web exists (the API rewrite must come BEFORE the SPA fallback):

```json
{
  "rewrites": [
    { "source": "/api/:path*", "destination": "https://<admin-api-host>/api/:path*" },
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

## 4. First start: the owner account

1. Set `OWNER_NAME` and `OWNER_EMAIL` (Render Shell, or locally with the production `MONGO_URI`).
2. Run `npm run seed` (`src/scripts/createOwner.js`). It creates the only owner with a RANDOM password and prints it
   once: save it in a password manager. Running it again does nothing (`Owner already exists`).
3. Log in: the owner must set up Google Authenticator at the first login (two-factor is required for the owner).
4. Lost phone of the owner: `npm run reset-owner-mfa -- --yes`. Forgotten password: `npm run reset-owner-password -- --yes`
   (prints a new random password once). Both write to the audit log.

## 5. Which seeds where

- Production (real reference data only): `npm run seed:professions`, then `npm run seed:catalog`. The catalog content
  was PROPOSED by an AI: a licensed physiotherapist and a nurse must review the names, checklists, durations and
  prices before real use (read `src/scripts/seedCatalog.js` first).
- Development and the defense demo: the fake-data seeds, in the order of `docs/SEEDS.md`. They refuse to run with
  `NODE_ENV=production`.

## 6. Before the defense

1. Back up the database: `mongodump --uri "<MONGO_URI>"` (or an Atlas snapshot if the plan has it).
2. Wake the services (open `/api/v1/health`).
3. Run the Postman folder "Step 17 - Smoke test" against the deployed URL (set `baseUrl` to
   `https://<admin-api-host>/api/v1`).
4. Keep the Postman collection and `docs/api/ADMIN-API.md` open.

## 7. Rollback

Render > the service > Events (or Deploys) > pick the previous successful deploy > Redeploy (or "Rollback to this
deploy"). A change of `docs/database/SCHEMA.md` (a new `schemaVersion`) must be deployed in BOTH APIs together, and
rolled back together.
