# Tabibi Go — Database Migration Report

* Status: **code/schema alignment complete; database migration NOT yet applied.**
* Reason: applying the migration requires live Atlas credentials and an IP-whitelisted network, which
  were intentionally **not** provided to the assistant ("inspect the DB first"). No connection has
  been attempted with real credentials, and **no claim of a successful Atlas connection is made here.**
* Tooling: `scripts/db/inspect-databases.js` (read-only) and `scripts/db/migrate-to-tabibi-go.js`
  (dry-run by default, `--apply` to write).

---

## 1. Existing database configurations found

| Source | Configuration | Notes |
|---|---|---|
| Client API (before this work) | database `TabibiGo-Users`, documented in `apps/client/api/*` docs | legacy, name mismatch with the target |
| Client API (now) | `MONGO_URI` + `MONGO_DB_NAME` (default `tabibi_go`) | `apps/client/api/src/config/database.js` |
| Admin API | `MONGO_URI` (database name read from the URI) | `apps/admin/api/src/config/database.js`; `config.env.example` now points at `.../tabibi_go` |
| Target (both) | one database **`tabibi_go`** | `docs/database/SCHEMA.md` §1 |

The Admin API's own environment file (`config.env`) is not committed, so its previously-used database
name could not be read from the repository. `config.env.example` was updated to the shared URI with
`.../tabibi_go`.

---

## 2. What must be inspected before migrating

The following facts can only be established against the live cluster:

1. Which databases currently exist and which contain data (`TabibiGo-Users`, the admin's previous
   database, and any others).
2. Per-database document counts and index lists.
3. Which collections are duplicated between the source database(s) and `tabibi_go`.
4. Whether duplicate users exist (same person in two databases) and whether their unique keys
   (`email`, `phone`, `googleId`) would collide.
5. Whether existing ObjectId references stay valid after a copy (they do, if `_id` is preserved).
6. Whether any collection already in `tabibi_go` has a conflicting unique index.

`node scripts/db/inspect-databases.js --uri "<MONGO_URI>"` performs exactly this audit and redacts
credentials in its output.

---

## 3. Duplicate-collection analysis (static)

Based on the models in both servers (see [DATABASE_ARCHITECTURE.md](DATABASE_ARCHITECTURE.md)):

* **Same logical entity, same name on both sides (safe to share one collection):**
  `users`, `patientprofiles`, `patientverifications`, `providerprofiles`, `providerapplications`,
  `professions`, `servicecatalogs`, `providerserviceaccesses`, `services`, `bookings`,
  `notifications`, `ledgerentries`, `banktopups`.
* **Client-only (must be migrated if the legacy DB holds data worth keeping):**
  `Service_Requests`, `Patient_Requests`, `Provider_Verifications`, `User_Documents`,
  `Document_Audit_Logs`, `Service_Audit_Logs`, `Exceptional_Cancellation_Requests`,
  `Service_Categories`, `Time_Proposals`, `Provider_Balances`, `otpcodes`, `refreshtokens`,
  `offers`, `ratings`.
* **Never copied from the Client DB:** the Admin-only collections (`staffs`, `sessions`,
  `mfacredentials`, `auditlogs`) and the contract-shared-but-Admin-side-only collections
  (`interviews`, `practicalexams`, `providerdocuments`, `platformsettings`).
* **Similar-but-different names that must NOT be merged:** e.g. `User_Documents` (Client) vs
  `providerdocuments` (Admin); `Provider_Verifications` (Client) vs `providerapplications` (Admin).
  These represent different entities.

---

## 4. ObjectId and relationship safety

* The migration **preserves `_id`**: every write is `updateOne({ _id: doc._id }, { $setOnInsert: doc },
  { upsert: true })`. Relational fields (`userId`, `providerId`, `catalogId`, …) therefore keep
  pointing at the same documents.
* Documents that already exist in the target are **left untouched** (`$setOnInsert` only) — this is
  what makes the script safe to re-run (idempotent) and prevents overwriting live data.
* A pre-flight duplicate check inside the script reports rows whose unique keys already exist in the
  target so they can be resolved by a human instead of failing the whole run.

---

## 5. Unique-index conflicts (risk)

Both servers build indexes at start-up (`autoIndex`), so a conflicting non-partial unique index can
reject a legitimate second document. All optional-unique fields were converted to **partial unique
indexes** to remove this risk:

| Collection | Index | Change |
|---|---|---|
| `users` | `phone` | partial (`$type: 'string'`) — identical on both sides |
| `users` | `email` | partial (was plain unique on the Client side) |
| `users` | `googleId` | partial |
| `professions` | `name` | partial (was plain unique) |
| `professions` | `code` | partial (Admin `code` index made partial) |
| `servicecatalogs` | `code` | partial (Admin `code` index made partial) |

**Caveat:** if the target collections already contain a *plain* unique index on one of these fields,
MongoDB will keep the old, stricter index. Run `npm run db:indexes` (or drop the old index) after the
migration — the inspection script lists current indexes so this can be confirmed.

---

## 6. Migration strategy (safe, idempotent)

1. **Back up first.** `--backup <dir>` writes every source document to JSON before any write.
2. **Inspect.** Read-only audit of both databases (counts, indexes, duplicates).
3. **Dry run.** `node migrate-to-tabibi-go.js --source "<src uri>"` prints the plan and writes nothing.
4. **Apply.** `--apply` upserts by `_id` with `$setOnInsert`, preserving ObjectIds.
5. **Verify.** Re-run the inspection; confirm counts and spot-check cross-visibility.

Nothing in the tooling drops a database, deletes a collection, clears data, or writes without
`--apply`. If the pre-flight check finds a data-loss risk, the run **stops** and prints the plan for
review instead of proceeding.

---

## 7. Operations completed

* [x] Both servers configured to the shared database `tabibi_go`.
* [x] Shared collections renamed/aligned on the Client side to the SCHEMA.md names.
* [x] Shared fields, enums, money units and indexes aligned (see the schema decisions log).
* [x] Partial unique indexes installed where optional fields are unique.
* [x] Idempotent migration tooling written (`scripts/db/*`).
* [x] `.env.example` templates created for both servers with the shared `MONGO_URI`.
* [x] Root `.gitignore` excludes `storage/` and `uploads/`; secrets and `node_modules` excluded.

## 8. Operations remaining (need credentials)

* [ ] Run the read-only inspection against the real cluster and record real counts/indexes.
* [ ] Decide, from the inspection, which legacy collections hold data worth carrying over.
* [ ] Produce and run the dry run, then the applied migration with `--backup`.
* [ ] Rebuild/verify indexes (`npm run db:indexes`).
* [ ] Re-run the 15-point verification below with a real connection.

---

## 9. Verification results (Section 10 checklist)

Legend: **PASS** = verified locally; **BLOCKED** = needs live Atlas credentials; **N/A** = not applicable.

| # | Check | Status | Evidence / blocker |
|---|---|---|---|
| 1 | Client Backend starts on 5000 | PARTIAL | app module loads (`CLIENT_APP_LOAD_OK`); full listen needs a DB connection |
| 2 | Admin Backend starts on 5001 | PARTIAL | app module loads (`ADMIN_APP_LOAD_OK` with `CORS_ORIGINS` set); full listen needs a DB connection |
| 3 | Both run simultaneously | BLOCKED | separate processes/ports configured + `start-both.ps1`; not yet run together against Atlas |
| 4 | Both connect to the same Atlas DB | BLOCKED | requires credentials + IP whitelist |
| 5 | Both use database `tabibi_go` | PASS (config) | Client `dbName` default `tabibi_go`; Admin reads DB from URI `.../tabibi_go` |
| 6 | Shared collections use compatible schemas | PASS (static) | names/fields/enums/indexes aligned per SCHEMA.md |
| 7 | Client records visible to Admin | BLOCKED | needs live DB (same `users`/`providerprofiles` docs) |
| 8 | Admin updates visible to Client | BLOCKED | needs live DB |
| 9 | Authentication works independently | PASS (static) | separate JWT secrets, separate session stores, separate middleware |
| 10 | Role-based authorization intact | PASS (static) | Client roles patient/provider; Admin roles owner/super-admin/admin |
| 11 | Existing API endpoints still work | PASS (static) | route mounts unchanged on both servers |
| 12 | Reports/aggregations functional | BLOCKED | needs live DB |
| 13 | Provider application workflow functional | PASS (static) | upsert path + partial indexes prevent the duplicate-key trap |
| 14 | No duplicate collections created | PASS | both servers name shared collections identically; client-only collections preserved |
| 15 | No secrets exposed in Git | PASS | `.env`/`config.env` ignored; `.env.example` files hold placeholders only |

---

## 10. Risk register

| Risk | Mitigation |
|---|---|
| Overwriting live data during migration | `$setOnInsert` only + `--backup` + dry-run default |
| Duplicate users / unique-key collisions | Pre-flight duplicate report; resolve manually before apply |
| Stale non-partial unique indexes in Atlas | Inspection lists indexes; rebuild with `npm run db:indexes` |
| Client document workflow not yet on shared `providerdocuments` | Documented gap in DATABASE_ARCHITECTURE.md §6; does not block shared entities |
| Credentials committed by accident | `.gitignore` covers `.env`/`config.env`/`storage`/`uploads`; templates only |
