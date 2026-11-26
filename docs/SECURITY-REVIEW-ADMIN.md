# Admin API: security review (Step 17B)

Reviewed from the code of `apps/admin/api/src` on 2026-11-26 (85 endpoints, see the index in
`docs/api/ADMIN-API.md`). Result per item: **pass**, **fixed** (what changed) or **open** (what Khaled decides).

| # | Item | Result |
|---|---|---|
| 1 | Routes behind login, roles and passwords | pass |
| 2 | Rate limiters | pass (note on the store) |
| 3 | Headers, CORS, cookie, proxy | pass |
| 4 | Errors and logs | pass (one note) |
| 5 | Injection and mass assignment | fixed (audit `actor` filter) |
| 6 | Body size, files | pass |
| 7 | Privacy | pass |
| 8 | Money integrity | pass |
| 9 | Races | pass for every status change; four last-write-wins edits listed |
| 10 | Dependencies | pass: `npm audit --omit=dev` found 0 vulnerabilities |
| 11 | Repository hygiene | pass |
| 12 | Performance by reading | pass for the MVP size; queries without an index listed |
| 13 | Residual risks | ranked table at the end |

## 1. Login, roles and passwords

- Public routes: `GET /health`, `POST /auth/login`, `POST /auth/mfa/verify`, `POST /auth/mfa/enroll/start`,
  `POST /auth/mfa/enroll/confirm`, `POST /auth/refresh`. Every other route starts with `protect`
  (`router.use(protect, ...)` or `protect` on the route). The two-factor steps need a signed `mfaToken` with the right
  purpose; refresh needs the HttpOnly cookie and passes `checkOrigin`.
- Each router applies the permission or role of the guide: `requirePermission(<area>)` for providers, patients,
  services, balance, commission, bookings, reports; `restrictTo('owner', 'super-admin')` for staff, catalog writes,
  revoke, adjustments, reconciliation and the commission change; `restrictTo('owner')` for the audit log.
- `reauthenticate` (current password, with `reauthLimiter`) is on: change password, own two-factor setup / disable /
  recovery codes, every staff change, service access revoke, both top-up records, adjustments, commission change.
  Rejecting a top-up moves no money and does not ask (a decision of the plan).

## 2. Rate limiters (`middlewares/rateLimiters.js`)

`globalLimiter` 300 per 10 minutes per IP on `/api`; `loginLimiter` 20 failed logins per 15 minutes; `mfaLimiter` 30
failed codes per 15 minutes; `reauthLimiter` 10 wrong passwords per 15 minutes per staff account. The answer is the
plain 429 `Too many requests. Please try again later.` with no detail. Accounts also lock themselves (5 wrong
passwords, 5 wrong codes). Note: the counters live in memory, so they are per instance and reset on restart; a Redis
store is in BACKLOG.md (needed only with more than one instance).
The global limit can be changed with the optional `RATE_LIMIT_GLOBAL_MAX` (default 300): staff working behind one
office IP share it, and a full Postman run in a few minutes goes over 300 (it answers 429 until the window passes or
the server restarts).

## 3. Headers, CORS, cookie, proxy

`helmet()` is the first middleware. CORS accepts only the origins of `CORS_ORIGINS`, with `credentials: true`. The
refresh cookie is HttpOnly and SameSite=Strict; in production it is `__Host-refreshToken` with Secure and Path=/,
locally `refreshToken` with Path=/api/v1/auth (the narrowest path that works). `trust proxy` reads `TRUST_PROXY`.

## 4. Errors and logs

In production a non-operational error answers 500 `Something went wrong!`; the stack is only sent when
`NODE_ENV=development`. morgan runs only in development and logs method, URL, status and time (no bodies).
Every `console` call was read: `server.js` (start and crash lines: names and messages), `config/database.js`
(`<label> failed: <message>` for scripts), the audit, notification and dashboard services (an action or type name and
an error message) and `errorHandler.js` (`console.error('ERROR', err)` for unexpected errors only). None prints a
token, password, hash, two-factor secret, file URL, full phone number or transfer reference.
Note: the unexpected-error line prints the whole error object to the server log; a structured logger that keeps only
name, message and stack is a small later improvement (BACKLOG.md).

## 5. Injection and mass assignment

- `sanitizeFilter` is on (`config/database.js`, loaded by `server.js` and every script); every operator the code adds
  is wrapped in `mongoose.trusted`.
- No controller passes `req.body` or `req.query` straight to the database: every body goes through its validator,
  which replaces `req.body` with the checked, whitelisted fields (`pick`), and services build their filters from
  named, checked values.
- Ids: URL ids go through `router.param(..., checkIdParam)`; body and query ids through `isId`.
  **Fixed:** the `actor` filter of `GET /audit-logs` was only type-checked (a bad value ended as a cast error); it now
  goes through `validators/auditValidator.js` (400 `actor must be a valid id`).
- Search texts (`q` of the catalog and of the balances) are trimmed, at most 50 characters and escaped with
  `utils/escapeRegex.js`. Aggregations use only validated values (dates from `utils/reportRange.js`, fixed enums).

## 6. Body size and files

`express.json({ limit: '10kb' })` (413 above it). No route accepts files: document and photo links are written by the
Client API; the Admin API only reads them.

## 7. Privacy

- `healthInfo` appears only in `patientProfileModel.js` (`select: false`); no query selects it.
- The booking `address` is `select: false` in `bookingModel.js` and never selected.
- Phones are shown only masked (`utils/maskPhone.js`): patients, patient verifications, bookings.
- File URLs are returned only in the application detail (documents) and the patient verification detail; they are
  never logged and the audit `meta` whitelist has no field for them.
- Interview and exam `notes` (staff only) never go into a notification (`vars` never carry them) or the audit log
  (no `notes` key in the `meta` whitelist).

## 8. Money integrity

- Only `postLedgerEntry` (`services/ledgerService.js`) changes `providerprofiles.balance` (`$inc` together with the
  ledger insert). The only other writes are the fake-data seed resets (native collection, filtered by their own fake
  ids, with a loud comment): `seedBalance.js`, `bookingCleanup.js`, `seedServiceAccess.js`.
- Every route that moves money runs in ONE transaction and posts through `postLedgerEntry`:

| Route | Transaction contents |
|---|---|
| `POST /balance/top-ups` | create the recorded top-up + ledger `top_up` + balance |
| `PATCH /balance/top-ups/:id/record` | conditional pending to recorded (+ corrected amount) + ledger `top_up` + balance |
| `POST /balance/providers/:providerId/adjustments` | ledger `adjustment` + balance |

- `ledgerEntryModel.js` blocks `save` of an existing entry and every update and delete operation.
- Idempotency keys follow SCHEMA.md: `welcome:<providerId>`, `topup:<banktopupId>`, `commission:<bookingId>`,
  `adjustment:<requestId>`; a duplicate aborts the transaction (409).
- `GET /balance/reconciliation` answers `ok: true` on the seeded data, also after `seed:bookings` (Postman L46, W52).

## 9. Races

Every status change is a conditional update that answers 409 when it loses: applications, documents, interviews,
exams (both kinds), patient verifications, catalog activate / deactivate, service accesses, top-ups, sessions
(refresh rotation), two-factor codes and activation. Four EDITS are last-write-wins (no state machine, the later edit
simply replaces the earlier one): staff permissions / role / active flag (`staff.save()`), profession edits, catalog
field edits, and the commission rate. Acceptable for the MVP; a version check (`If-Match` or `__v`) is in BACKLOG.md.

## 10. Dependencies

`npm audit --omit=dev` (2026-11-26): **found 0 vulnerabilities**. No `npm audit fix`, no version changed.

## 11. Repository hygiene

- `.gitignore` (repository root) ignores `config.env`, `.env`, `.env.*`, `node_modules/`, `postman/` and `.postman/`.
- `config.env.example` lists exactly the variables the code reads: NODE_ENV, PORT, MONGO_URI, JWT_SECRET,
  MFA_ENCRYPTION_KEY, CORS_ORIGINS, TRUST_PROXY, RATE_LIMIT_GLOBAL_MAX, MONGO_AUTO_INDEX, OWNER_NAME, OWNER_EMAIL, with no value.
- Search of the tracked files for a MongoDB connection string with a password or a long random string (config.env
  and .env excluded): hits only in `apps/admin/api/package-lock.json` (the `integrity` hashes of npm packages) and
  `apps/admin/api/TabibiGo-Admin.postman_collection.json` lines 3678, 5193, 12900, 14815, 15368 (a made-up test token
  and URLs with the all-zero id). No secret.

## 12. Performance by reading

| List | Index used (SCHEMA.md) |
|---|---|
| provider applications | `{ status, submittedAt }`; documents, interviews, exams by `applicationId` |
| patient verifications | `{ status, createdAt }`; history by `{ patientId, createdAt }` |
| patients | `{ identityStatus, createdAt }` when filtered |
| service catalog | `{ isActive, professionIds }` |
| service accesses | `{ status, requestedAt }`; by provider `{ providerId, catalogId }` |
| service cards | `{ providerId, status }`, `{ catalogId, status }` |
| ledger | `{ providerId, createdAt }`, `{ type, createdAt }` |
| top-ups | `{ status, createdAt }`, `{ providerId, createdAt }` |
| bookings | `{ status, scheduledAt }`, `{ providerId, scheduledAt }`, `{ patientId, scheduledAt }`, `{ createdAt }` |
| reports | bookings `{ createdAt }`; ledger `{ type, createdAt }` |
| audit log | `{ createdAt }`, `{ actor, createdAt }` |

Queries with no matching index (acceptable at the MVP size; no private index added, SCHEMA.md rule):
the balances list sorted by `balance` and its `q` prefix on `providerprofiles.fullName`; the catalog `q` prefix on the
names; patients with no filter (sort by `createdAt`); bookings filtered only by `catalogId`, `source` or
`paymentStatus`; the top lists and the dashboard on `bookings.completedAt`; the ledger filtered only by a date range;
the audit log filtered by `action`; the staff list (a few rows). If the data grows, propose in SCHEMA.md:
`providerprofiles { balance: 1 }`, `bookings { status: 1, completedAt: -1 }`, `ledgerentries { createdAt: -1 }`.

## 13. Residual risks (ranked)

| # | Risk | What would fix it |
|---|---|---|
| 1 | The database user of the API can do more than it needs until the Atlas roles are applied | Create the two custom roles of `docs/database/ATLAS-HARDENING.md` |
| 2 | Transactions fail on a standalone MongoDB (local `mongod` without a replica set): approvals and money routes answer 500 | Use Atlas, or a local replica set (`docs/DEPLOY-ADMIN.md`) |
| 3 | Rate limit counters are per instance and reset on restart | A shared Redis store if more than one instance runs (BACKLOG.md) |
| 4 | Several staff behind one office IP share the global limit of 300 requests per 10 minutes | Set `RATE_LIMIT_GLOBAL_MAX` higher in production (for example 2000) |
| 5 | Two-factor is optional for plain admins | Add `admin` to `MFA.requiredRoles` (one line) when the team agrees |
| 6 | Last-write-wins edits (staff, professions, catalog fields, commission) | A version check on those edits (BACKLOG.md) |
| 7 | `MFA_ENCRYPTION_KEY` lost or changed makes every saved two-factor secret unreadable | Keep it in a password manager; to rotate, reset two-factor for everyone (`reset-owner-mfa`, staff reset) |
| 8 | The unexpected-error log prints the whole error object | A structured logger with name, message and stack only |
| 9 | Some list filters have no index (section 12) | Propose the indexes in SCHEMA.md when the data grows |
