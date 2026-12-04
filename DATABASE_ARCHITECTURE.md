# Tabibi Go — Database Architecture

* Scope: the single MongoDB Atlas database **`tabibi_go`** shared by the Client API
  (`apps/client/api`, port 5000) and the Admin API (`apps/admin/api`, port 5001).
* Authoritative field/type/enum/index spec: [`docs/database/SCHEMA.md`](docs/database/SCHEMA.md).
  This document is the *map*: which collection exists, which server owns it, which server may read
  or write it, and how the documents relate.
* Model of record for collection names: the third argument of `mongoose.model(...)` in each server.
  Both servers name the shared collections **exactly the same**.

---

## 1. Architecture and ownership

* **One cluster, one database (`tabibi_go`).** Both servers read their own `MONGO_URI` and both name
  the same database. There is no second database and no server-to-server API in the MVP.
* **Two independent programs** — separate code, separate secrets, separate login systems. They meet
  only in the database.
* **Ownership column** (from SCHEMA.md §1): `C` = Client API writes it, `A` = Admin API writes it,
  `S` = seed script writes it, `-` = read only.
* Staff identities never leak into client-facing reads: admin staff ids appear in shared documents
  only as plain ObjectIds (`reviewedBy`, `revokedBy`, `recordedBy`, `createdBy`, `updatedBy`), and the
  Client API never populates or returns them.
* **Health data isolation:** `patientprofiles.healthInfo` is `select:false` and the Admin API must
  never read it.

---

## 2. A. Shared collections

Accessed by *both* servers on purpose. Each side declares the same collection name, the same fields
and enums, and the same indexes.

| Collection | Client model (`apps/client/api`) | Admin model (`apps/admin/api`) | Who creates | Who may write | Notable indexes |
|---|---|---|---|---|---|
| `users` | `models/User.js` | `models/userModel.js` | C | C (A: read only) | `{phone}` unique-when-set, `{email}` unique-when-set, `{googleId}` unique-when-set |
| `patientprofiles` | `models/PatientProfile.js` | `models/patientProfileModel.js` | C | C everything; A only `identityStatus` | `{userId}` unique, `{identityStatus, createdAt}` |
| `patientverifications` | `models/PatientVerification.js` | `models/patientVerificationModel.js` | C | C create; A decide | `{patientId, createdAt}`, `{status, createdAt}`, `{patientId}` unique-when-pending |
| `providerprofiles` | `models/ProviderProfile.js` | `models/providerProfileModel.js` | C | C everything; A `isApproved`, `balance` | `{userId}` unique, `{professionId, isApproved}`, `baseLocation.coordinates` 2dsphere |
| `providerapplications` | `models/ProviderApplication.js` | `models/providerApplicationModel.js` | C | C submit/re-apply; A review | `{providerId}` **unique**, `{status, submittedAt}` |
| `professions` | `models/Profession.js` | `models/professionModel.js` | A, S | A, S (C read) | `{code}` unique-when-set |
| `servicecatalogs` | `models/ServiceCatalog.js` | `models/serviceCatalogModel.js` | A, S | A, S (C read) | `{code}` unique-when-set, `{isActive, professionIds}` |
| `providerserviceaccesses` | `models/ServiceAccess.js` | `models/providerServiceAccessModel.js` | C | C request/re-request; A review/revoke | `{providerId, catalogId}` **unique**, `{status, requestedAt}` |
| `services` (cards) | `models/Service.js` | `models/serviceModel.js` | A (on approval) | C publish/edit; A unpublish on revoke | `{serviceAccessId}` unique, `{providerId, status}`, `{catalogId, status}` |
| `bookings` | `models/Booking.js` | `models/bookingModel.js` | C | C (A: read only) | `{status, scheduledAt}`, `{providerId, scheduledAt}`, `{patientId, scheduledAt}`, `{createdAt}` |
| `notifications` | `models/Notification.js` | `models/notificationModel.js` | C and A | insert on both; C sets `readAt` | `{userId, readAt, createdAt}`, `{eventKey}` unique-when-set |
| `ledgerentries` | `models/Ledger.js` | `models/ledgerEntryModel.js` | C and A | append-only on both | `{idempotencyKey}` **unique**, `{providerId, createdAt}`, `{type, createdAt}` |
| `banktopups` | `models/TopUpNotice.js` | `models/bankTopupModel.js` | C | C create pending; A record/reject | `{transferReference}` **unique**, `{status, createdAt}`, `{providerId, createdAt}` |
| `otpcodes` | `models/OTPCode.js` | — (Admin does not use) | C | C | TTL on expiry |
| `refreshtokens` | `models/RefreshToken.js` | — | C | C | token hash, TTL |
| `offers` | `models/Offer.js` | — | C | C | `{requestId}`, `{providerId}` |
| `ratings` | `models/Rating.js` | — | C | C | `{bookingId}` unique |

> `otpcodes`, `refreshtokens`, `offers`, `ratings` are listed by SCHEMA.md §4.19 as the Client's own
> collections that Admin never touches. They live in `tabibi_go` alongside everything else, so they
> are "shared-database, client-owned" rather than literally shared.

`interviews`, `practicalexams`, `providerdocuments` and `platformsettings` are **shared by contract**
(SCHEMA.md: the Admin API writes them, the Client API reads them) but the Client API has **no model**
for them yet, so today they exist only on the Admin side. They are therefore grouped separately in
§4 D — they are *not* Admin-private data.

---

## 3. B. Client-specific collections

Written and read **only** by the Client API. The Admin API has no model for any of them.

| Collection | Model | Purpose |
|---|---|---|
| `Service_Categories` | `ServiceCategory.js` | client-side service taxonomy |
| `Service_Requests` | `ServiceRequest.js` | patient service request lifecycle |
| `Patient_Requests` | `PatientRequest.js` | patient-initiated requests |
| `Time_Proposals` | `TimeProposal.js` | rescheduling proposals |
| `Provider_Verifications` | `ProviderVerification.js` | provider identity/verification stages |
| `User_Documents` | `UserDocument.js` | uploaded documents (versioned) + metadata |
| `Document_Audit_Logs` | `DocumentAuditLog.js` | append-only document audit trail |
| `Service_Audit_Logs` | `ServiceAuditLog.js` | append-only service audit trail |
| `Exceptional_Cancellation_Requests` | `ExceptionalCancellationRequest.js` | cancellation exceptions |
| `Provider_Balances` | `ProviderBalance.js` | the Client's **EGP** balance view (the shared `providerprofiles.balance` stays in piastres) |
| `otpcodes`, `refreshtokens`, `offers`, `ratings` | see §2 | client-owned auth + marketplace data |

These are preserved as-is. No rename, no merge: they are not the same logical entity as any Admin
collection.

---

## 4. C. Admin-specific collections

Written and read **only** by the Admin API. The Client API has **no** model and **no** reference to any
of them. `staffs`, `sessions` and `mfacredentials` are the Admin's own authentication stack and must
stay exclusively the Admin's.

| Collection | Model | Purpose |
|---|---|---|
| `staffs` | `staffModel.js` | admin panel accounts (owner / super-admin / admin) + permissions |
| `sessions` | `sessionModel.js` | one doc per logged-in admin device (refresh-token family) |
| `mfacredentials` | `mfaCredentialModel.js` | TOTP two-factor secrets (AES-256-GCM) + recovery codes |
| `auditlogs` | `auditLogModel.js` | append-only "who did what" log |

## 4. D. Shared by contract, Client side not yet implemented

SCHEMA.md marks these as shared (Admin writes, Client reads), but the Client API has **no model** for
them yet, so today they exist only on the Admin side. They are pending Client work (see §6), not
Admin-private data.

| Collection | Admin model | Intended access | Current state |
|---|---|---|---|
| `providerdocuments` | `providerDocumentModel.js` | Client creates, Admin decides | Client uploads land in its own `User_Documents` instead (§6) |
| `interviews` | `interviewModel.js` | Admin writes, Client reads | Client read not implemented |
| `practicalexams` | `practicalExamModel.js` | Admin writes, Client reads | Client read not implemented |
| `platformsettings` | `platformSettingModel.js` | Admin writes, Client reads | Client read not implemented; Client uses its own rate (§6) |

---

## 5. Relationships (ObjectId graph)

```
users ──1:1── patientprofiles ──1:N── patientverifications
  │                 │
  │                 └──1:N── bookings
  └──1:1── providerprofiles ──1:1── providerapplications ──1:N── (interviews | practicalexams)
                    │                        │
                    │                        └──1:N── providerdocuments
                    ├──1:N── providerserviceaccesses ──0:1── services (card)
                    ├──1:N── bookings
                    ├──1:N── ledgerentries        (append-only balance history)
                    └──1:N── banktopups

servicecatalogs ──N:M── professions         (servicecatalogs.professionIds)
notifications.userId  ──► users
```

* Every reference is an ObjectId; the field name ends in `Id` (e.g. `providerId`).
* Cross-document state changes are conditional (`findOneAndUpdate` with the current status in the
  filter) and, where several documents must move together, wrapped in a transaction (SCHEMA.md §7).
* Money moves `providerprofiles.balance` **only** together with a `ledgerentries` row and an `$inc`,
  inside one transaction; `balanceAfter` is fixed at write time and never edited.

---

## 6. Known gaps (remaining alignment work)

The integration took the **pragmatic** route: renames + shared fields the Admin actually reads, while
keeping the Client's own auth, extra fields, routes and responses working. Consequently a few
SCHEMA.md shared collections are not yet used by the Client API.

**Type** column: *Unfinished* = a feature that simply is not wired yet (nothing is broken);
*Inconsistency* = the two servers would compute/store different values for the same thing.

| Area | Current state | Type | Impact | Planned |
|---|---|---|---|---|
| Provider documents | Client uploads to its own `User_Documents` (versioned, `userId`-keyed); Admin reads `providerdocuments` (`applicationId`/`providerId`-keyed) | Unfinished (structural mismatch) | An Admin reviewing an application sees no documents uploaded through the Client app | Bridge the Client document service to also write `providerdocuments`, or align the Admin reader |
| Interviews / practical exams | Admin writes; Client has no model yet | Unfinished | Client cannot show the provider the interview/exam date | Add a read-only Client model over `interviews` / `practicalexams` |
| Commission rate | Admin owns `platformsettings.commission_rate` (default 0.10); Client computes commission from its own `Provider_Balances.commissionRate` (default 0.15) | Inconsistency | Commission charged/reported by the Client can differ from the platform setting the Admin shows | Client should read `platformsettings` for the commission rate |
| Welcome credit | SCHEMA.md §4.14 says the Client writes a `welcome_credit` ledger row (5000 piastres) on provider creation; no Client code writes it (the enum value exists only in `models/Ledger.js`) | Unfinished | New providers get no welcome credit through the Client flow | Implement the welcome-credit write at provider creation |
| Provider identity verification | Client keeps `Provider_Verifications` separate from the application | Unfinished (double bookkeeping) | Provider vetting state exists in two places | Consolidate onto `providerapplications` over time |
| Legacy internal review API | Client still mounts `/api/internal/reviews` (HMAC `verifyInternalService`) — the old service-to-service design that SCHEMA.md A-02 replaced with the shared database | Legacy / dead code | Unused surface; two review paths exist and can confuse | Remove once confirmed unused; not an error |

These are documented, not hidden. None of them is a runtime error: every existing Client and Admin
endpoint keeps working. The shared entities that *are* wired
(`users`, `providerprofiles`, `providerapplications`, `providerserviceaccesses`, `professions`,
`servicecatalogs`, `services`, `bookings`, `notifications`, `ledgerentries`, `banktopups`,
`patientprofiles`, `patientverifications`) are consistent on both sides.

---

## 7. Money and enums (must match on both sides)

* **Integer piastres** for `providerprofiles.balance`, `ledgerentries.amount`,
  `ledgerentries.balanceAfter`, `banktopups.amount` (1 EGP = 100 piastres).
* **EGP decimals** for prices: `servicecatalogs.priceReference`, `services.price`, `bookings.price`.
* Conversion `Math.round(egp * 100)` happens only at the Client's boundary
  (`apps/client/api/src/services/balance.service.js`).
* `LEDGER_TYPES` = `welcome_credit | top_up | commission | adjustment`.
* `TOPUP_STATUSES` = `pending | recorded | rejected`.
* `ACCESS_STATUSES` = `requested | in_assessment | approved | rejected | revoked`.
* The full enum set is in SCHEMA.md §3 and mirrored in
  `apps/admin/api/src/constants/schema.js`.

---

## 8. Index strategy for a shared collection

Because both servers may insert into the same collection while omitting different fields (the Client
signs in with email, the Admin contract uses phone; the Client seeds professions without a `code`),
every optional unique constraint uses a **partial unique index**:

```js
schema.index({ field: 1 }, { unique: true, partialFilterExpression: { field: { $type: 'string' } } });
```

Applied to: `users.phone`, `users.email`, `users.googleId`, `professions.name`, `professions.code`,
`servicecatalogs.code`, `notifications.eventKey`. Non-partial unique indexes remain for
`providerapplications.providerId`, `providerserviceaccesses.{providerId,catalogId}`,
`services.serviceAccessId`, `banktopups.transferReference`, `ledgerentries.idempotencyKey`.

---

## 9. Schema decisions log

| Decision | Rationale |
|---|---|
| Shared-DB-as-contract (no `/internal` API, no service token) | One team owns both sides; ADR-005 / SCHEMA.md A-02 |
| Admin SCHEMA.md is authoritative | Both servers are rewritten to match it where they share a collection |
| Partial unique indexes for optional identity fields | Lets both servers share one collection safely |
| Admin `userModel.phone` made optional (was required) | Client-created accounts have email but no phone; a required field would break Admin `save()` |
| `providerapplications` upserted on the Client side | Admin declares `{providerId}` unique; a re-application must update, not insert |
| Client money converted to piastres at the boundary only | Keeps Client screens in EGP while the shared ledger is integer piastres |
| Client legacy collections preserved, not renamed | They are client-only; renaming/merging would break the client app and risk data loss |
