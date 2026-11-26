# Tabibi Go: Database Schema (docs/database/SCHEMA.md)

- schemaVersion: 2
- Date: 2026-11-24
- Status: APPROVED v1 (2026-11-24, Khaled). v2 (2026-11-26) only documents an admin-only index (section 10)
- Written by: the Admin API editor (Step 9A). Adopted by: the Admin API and the Client API.

This file is the single source of truth for the shape of the MongoDB database that BOTH APIs use. When it disagrees with the Make documentation (DB tab) or with the old provider-auth SCHEMA.md, THIS FILE WINS. Section 9 lists every difference from the Make documentation.

## 0. Rules for both APIs

1. Names, types, enums, defaults and indexes below are exact. Do not rename, add or drop a field, an enum value or an index in code without changing this file first.
2. To change this file: edit it, raise `schemaVersion`, add one line to the changelog (section 10), and tell Khaled. Then both APIs follow.
3. The Writer column says who may write a field: `C` = Client API, `A` = Admin API, `S` = a seed script that Khaled runs. Never write a field you are not the writer of.
4. Every shared collection is declared in each API with the same collection name, the same fields and enums, and exactly the same indexes. Do not add a private index on a shared collection.
5. Money: see section 6. Ledger entries are append-only.
6. Files (photos, documents) are stored by the Client API. Both APIs treat a file URL as an opaque string and never log it.
7. The only secrets in the database are hashes (`codeHash`, `tokenHash`, staff password hashes). Plain codes, tokens and passwords are never stored or logged.
8. All dates are stored in UTC. Egypt time (Africa/Cairo) is only for display and for reports that group by day.

## 1. Architecture and ownership

- One MongoDB Atlas cluster and ONE database. Each API reads its own `MONGO_URI` from its own `config.env`; both must name the same database.
- The Admin API (`apps/admin/api`, port 3000) and the Client API (`apps/client/api`, port 4000) are two separate programs: separate code, separate secrets, separate login systems. They never call each other over HTTP. The database is where they meet, and this file is the contract.
- Admin-only collections (the Client API never reads or writes them): `staffs`, `sessions`, `mfacredentials`, `auditlogs`.
- Everything else is shared, with the ownership below. Admin staff ids appear in shared collections only as plain ObjectIds (`reviewedBy`, `revokedBy`, `recordedBy`, `createdBy`, `updatedBy`). The Client API never populates them and never shows them.

| Collection | Created by | Admin API may write | Client API may write |
|---|---|---|---|
| users | C | nothing (read: role, phone, email, phoneVerified, isActive, createdAt) | everything |
| patientprofiles | C | only `identityStatus` (inside the review transaction). NEVER read `healthInfo` | everything except setting `identityStatus` to verified or rejected |
| patientverifications | C | `status`, `rejectionReason`, `reviewedAt`, `reviewedBy` | create (status pending) |
| providerprofiles | C | `isApproved`; `balance` only together with a ledger entry | everything else; `balance` only together with a ledger entry |
| providerapplications | C | `status` (review steps), `rejectionReason`, `reviewedAt`, `reviewedBy` | create, `draft` to `submitted`, `rejected` to `draft` (re-apply), profile data |
| providerdocuments | C | `status`, `rejectionReason`, `reviewedAt`, `reviewedBy` | create |
| interviews | A | everything | read only |
| practicalexams | A | everything | read only |
| professions | A, S | everything | read only |
| servicecatalogs | A, S | everything | read only |
| providerserviceaccesses | C | status steps, `rejectionReason`, `reviewedAt`, `reviewedBy`, `revokedAt`, `revokedBy`, `revocationReason` | create (requested), re-request |
| services (cards) | A (on approval) | create the card; set `status` to unpublished when access is revoked | `description`, `price`, `durationMinutes`, `status` (draft, published, unpublished), `publishedAt` |
| bookings | C | nothing (read only) | everything |
| servicerequests, offers, ratings, otpcodes, refreshtokens | C | nothing (not used by Admin) | everything |
| notifications | C and A | insert only | insert, and set `readAt` |
| ledgerentries | C and A | insert only | insert only |
| banktopups | C | `status`, `rejectionReason`, `recordedBy`, `recordedAt`; may also create a row already `recorded` | create (status pending) |
| platformsettings | A, S | everything | read only |

## 2. Conventions

- Field names: camelCase. References to shared collections end with `Id` (`providerId`). References to a staff member are plain ObjectIds named `reviewedBy`, `revokedBy`, `recordedBy`, `createdBy`, `updatedBy`.
- Every collection has `_id`, `createdAt`, `updatedAt` (Mongoose `timestamps: true`), except where a section says otherwise (`ledgerentries` has no `updatedAt`).
- Collection names are written explicitly in the model (third argument of `mongoose.model`). They are the names used in this file.
- Required (Req) means required in the database. `-` means optional.
- "Unique when set" means a unique PARTIAL index with `partialFilterExpression: { field: { $type: 'string' } }`. Never use a plain unique index on an optional field.
- A rejection or revocation reason is text of 5 to 500 characters and is only allowed when the status says so.
- Status changes must be conditional (`findOneAndUpdate` with the current status in the filter) so two people cannot cross each other. The loser gets 409.
- Page size: default 20, never more than 100.

## 3. Shared enums (copy exactly)

| Name | Values |
|---|---|
| USER_ROLES | patient, provider |
| GENDERS | male, female |
| DOCUMENT_TYPES | national_id, degree, internship, license, syndicate_card, bls, experience, certificate, other |
| DOCUMENT_STATUSES | pending, approved, rejected |
| APPLICATION_STATUSES | draft, submitted, under_review, interview_required, approved, rejected |
| ASSESSMENT_TYPES | online, offline |
| ASSESSMENT_STATUSES | scheduled, completed, cancelled, rescheduled |
| ASSESSMENT_RESULTS | pending, passed, failed |
| IDENTITY_STATUSES (patient profile) | none, pending, verified, rejected |
| VERIFICATION_STATUSES (patient verification) | pending, verified, rejected |
| ACCESS_STATUSES | requested, in_assessment, approved, rejected, revoked |
| SERVICE_STATUSES | draft, published, unpublished |
| DELIVERY_MODES | home_visit |
| BOOKING_SOURCES | service, request |
| BOOKING_STATUSES | pending_provider, confirmed, upcoming, in_progress, completed, rated, provider_rejected, cancelled |
| PAYMENT_METHODS | cash |
| PAYMENT_STATUSES | unpaid, paid_cash |
| CANCELLED_BY | patient, provider, system |
| LEDGER_TYPES | welcome_credit, top_up, commission, adjustment |
| TOPUP_STATUSES | pending, recorded, rejected |
| SETTING_KEYS | commission_rate |
| NOTIFICATION_ENTITY_TYPES | booking, service, service_access, service_request, offer, assessment, provider_application, provider_document, patient_verification, bank_topup |
| NOTIFICATION_TYPES | booking_confirmed, booking_rejected, booking_cancelled, booking_upcoming, booking_completed, booking_reminder, booking_no_answer, booking_insufficient_balance, time_proposed, time_proposal_expired, offer_received, offer_accepted, offer_rejected, request_expired, request_cancelled, request_reopened, service_access_requested, assessment_scheduled, assessment_result, service_approved, service_rejected, service_revoked, application_decision, document_rejected, patient_verification_reviewed, balance_low, balance_negative, top_up_recorded, top_up_rejected, balance_adjusted |

## 4. Collections

### 4.1 Admin-only collections (staffs, sessions, mfacredentials, auditlogs)

Written from the real models (`staffModel.js`, `sessionModel.js`, `mfaCredentialModel.js`, `auditLogModel.js`). Secrets are only ever stored as hashes or encrypted, and never returned.

#### staffs (collection `staffs`)

The owner, super-admins and admins of the admin panel.

| Field | Type | Notes |
|---|---|---|
| name | String | required, trimmed, up to 100 characters |
| email | String | required, lowercase, trimmed, up to 254 characters, email pattern |
| role | String enum `owner`, `super-admin`, `admin` | default `admin`. owner > super-admin > admin. Only one owner |
| permissions | Array of String enum `providers`, `patients`, `services`, `bookings`, `reports`, `balance`, `commission` | default `[]`. The owner always has every area |
| password | String | bcrypt hash (cost 12), required, `select: false`. The plain password (10 characters to 72 bytes) is never stored |
| passwordConfirm | String | only checked while a new password is saved, never stored |
| passwordChangedAt | Date | set when the password changes; older sessions and tokens stop |
| createdBy | ObjectId (staffs) | who created the account |
| lastLoginAt | Date | |
| failedLoginAttempts | Number | default 0. 5 wrong passwords lock the login for 15 minutes |
| lockedUntil | Date | |
| mfaEnabled | Boolean | default false. Two-factor is on (the secret is in `mfacredentials`) |
| active | Boolean | default true, `select: false`. Deactivated staff are hidden from find queries |
| createdAt, updatedAt | Date | timestamps |

Indexes: `{ email: 1 }` unique. `{ role: 1 }` unique with `partialFilterExpression: { role: 'owner' }` (only one owner).

Client API: no access.

#### sessions (collection `sessions`)

One document per logged-in device: a refresh token family (ADR-028).

| Field | Type | Notes |
|---|---|---|
| staff | ObjectId (staffs) | required |
| ip | String | |
| userAgent | String | up to 300 characters |
| tokenHash | String | SHA-256 of the current refresh token, `select: false` |
| previousTokenHash | String | SHA-256 of the refresh token it replaced, `select: false` (reuse detection) |
| generation | Number | default 1, +1 on every refresh. The access token carries it as `gen` |
| lastUsedAt | Date | default now. Last normal activity (a refresh alone does not move it) |
| expiresAt | Date | required. Clean-up time only (TTL). The real limits (idle, maximum length per role) are checked on every request |
| revokedAt | Date | set when the session is ended (logout, revoke, stolen token, new password, two-factor change) |
| createdAt | Date | timestamps, createdAt only |

Indexes: `{ staff: 1 }`. `{ tokenHash: 1 }`. `{ previousTokenHash: 1 }`. `{ expiresAt: 1 }` TTL with `expireAfterSeconds: 0`.

Client API: no access.

#### mfacredentials (collection `mfacredentials`)

Two-factor (TOTP, Google Authenticator) data of one staff account.

| Field | Type | Notes |
|---|---|---|
| staff | ObjectId (staffs) | required, unique |
| secret | String | the active secret, encrypted with AES-256-GCM (`MFA_ENCRYPTION_KEY`) and tied to the staff id, `select: false` |
| pendingSecret | String | a new secret waiting for its first code, encrypted, `select: false` |
| pendingExpiresAt | Date | the setup must be confirmed before this |
| enabledAt | Date | |
| lastUsedStep | Number | default 0. The 30-second step of the last accepted code: an older or equal step is refused (no replay) |
| recoveryCodeHashes | Array of String | SHA-256 hashes of the one-time recovery codes, `select: false`, default `[]` |
| failedAttempts | Number | default 0. 5 wrong codes in a row lock two-factor for 15 minutes |
| lockedUntil | Date | |
| createdAt, updatedAt | Date | timestamps |

Indexes: `{ staff: 1 }` unique.

Client API: no access.

#### auditlogs (collection `auditlogs`)

Who did what, to what, when and from where. Append-only: every update and delete is blocked, and saving an existing entry is blocked.

| Field | Type | Notes |
|---|---|---|
| action | String enum `AUDIT_ACTIONS` (apps/admin/api/src/constants/audit.js) | required |
| actor | ObjectId (staffs) | who did it. Empty for a failed login or a local script |
| target | ObjectId | what it was done to |
| targetModel | String enum `AUDIT_TARGET_MODELS` (apps/admin/api/src/constants/audit.js) | which collection `target` points to. Entries without it point to `staffs` |
| meta | Object | only whitelisted keys are stored (see auditLogModel.js). Never a password, token, note, file URL, phone number or transfer reference |
| ip | String | |
| userAgent | String | |
| createdAt | Date | timestamps, createdAt only |

Indexes: `{ createdAt: -1 }`. `{ actor: 1, createdAt: -1 }` (a staff member's latest actions: dashboard and the actor filter).

Client API: no access.

### 4.2 users (collection `users`)

Sign-in identity of patients and providers (phone with an SMS code, or Google). The Admin API only reads it.

| Field | Type | Req | Rules | W |
|---|---|---|---|---|
| role | String enum USER_ROLES | yes | set at sign-up, never changes | C |
| phone | String | yes | Egyptian mobile in E.164: matches `^\+20(10\|11\|12\|15)\d{8}$` | C |
| email | String | - | lowercase, trimmed | C |
| googleId | String | - | never returned by any API; `select: false` | C |
| phoneVerified | Boolean | yes | default false | C |
| isActive | Boolean | yes | default true. Inactive accounts cannot sign in | C |

Indexes: `{ phone: 1 }` unique. `{ email: 1 }` unique when set. `{ googleId: 1 }` unique when set.

### 4.3 patientprofiles (collection `patientprofiles`)

| Field | Type | Req | Rules | W |
|---|---|---|---|---|
| userId | ObjectId (users) | yes | one profile per user | C |
| fullName | String | - | 2 to 80 characters. Locked after identity is verified | C |
| dateOfBirth | Date | - | the patient must be 16 or older. Locked after identity is verified | C |
| gender | String enum GENDERS | - | | C |
| location | Object `{ governorate, area, address, coordinates }` | - | `coordinates` is a GeoJSON Point | C |
| healthInfo | Object `{ conditions[], allergies[], medications[], notes }` | - | `select: false`. The Admin API must NEVER read it | C |
| identityStatus | String enum IDENTITY_STATUSES | yes | default `none`. Cache of the latest verification (see 5.3) | C and A |

Indexes: `{ userId: 1 }` unique. `{ identityStatus: 1, createdAt: -1 }`.

### 4.4 patientverifications (collection `patientverifications`)

One row per identity submission. A patient can submit again after a rejection.

| Field | Type | Req | Rules | W |
|---|---|---|---|---|
| patientId | ObjectId (patientprofiles) | yes | | C |
| idDocumentUrl | String | yes | photo of the national ID. Opaque, never logged | C |
| selfieUrl | String | yes | selfie. Opaque, never logged | C |
| status | String enum VERIFICATION_STATUSES | yes | default `pending` | C creates, A decides |
| rejectionReason | String | - | required when `rejected`, forbidden otherwise | A |
| reviewedAt | Date | - | | A |
| reviewedBy | ObjectId (staffs) | - | | A |

Indexes: `{ patientId: 1, createdAt: -1 }`. `{ status: 1, createdAt: 1 }`. `{ patientId: 1 }` unique with `partialFilterExpression: { status: 'pending' }` (only one pending submission per patient).

### 4.5 providerprofiles (collection `providerprofiles`)

| Field | Type | Req | Rules | W |
|---|---|---|---|---|
| userId | ObjectId (users) | yes | one profile per user | C |
| professionId | ObjectId (professions) | - | chosen during onboarding. Locked after the first service request | C |
| fullName | String | - | required before the application is submitted | C |
| photoUrl | String | - | opaque | C |
| bio | String | - | up to 1000 characters | C |
| yearsOfExperience | Number | - | 0 to 60 | C |
| education | Array of `{ degree, institution, year }` | - | | C |
| certifications | Array of `{ name, issuer, year }` | - | | C |
| serviceArea | Object `{ governorates[], radiusKm }` | - | | C |
| availability | Object `{ weeklySlots: [{ day, from, to }] }` | - | `day` 0 to 6, `from` and `to` are `HH:mm` | C |
| baseLocation | Object `{ coordinates: [lng, lat] }` | - | | C |
| isApproved | Boolean | yes | default false. Set to true when the application is approved (Admin) | A |
| ratingAvg | Number | - | 0 to 5. Empty (null) while `ratingCount` is 0 | C |
| ratingCount | Number | yes | default 0 | C |
| balance | Number (integer) | yes | PIASTRES. Default 0. Changes ONLY together with a ledger entry, in one transaction, with `$inc` (section 6) | C and A |

Indexes: `{ userId: 1 }` unique. `{ professionId: 1, isApproved: 1 }`. `{ 'baseLocation.coordinates': '2dsphere' }`.

### 4.6 providerapplications (collection `providerapplications`)

One application per provider.

| Field | Type | Req | Rules | W |
|---|---|---|---|---|
| providerId | ObjectId (providerprofiles) | yes | one application per provider | C |
| professionId | ObjectId (professions) | yes once submitted | snapshot of the profile profession when it was submitted | C |
| licenseNumber | String | - | up to 50 characters | C |
| licenseExpiry | Date | - | | C |
| status | String enum APPLICATION_STATUSES | yes | default `draft`. See 5.1 | C and A |
| submittedAt | Date | - | | C |
| reviewedAt | Date | - | time of the last review step. For approved or rejected it is the decision time | A |
| reviewedBy | ObjectId (staffs) | - | | A |
| rejectionReason | String | - | required when `rejected`, forbidden otherwise | A |

Indexes: `{ providerId: 1 }` unique. `{ status: 1, submittedAt: 1 }`.

### 4.7 providerdocuments (collection `providerdocuments`)

| Field | Type | Req | Rules | W |
|---|---|---|---|---|
| applicationId | ObjectId (providerapplications) | yes | | C |
| providerId | ObjectId (providerprofiles) | yes | | C |
| documentType | String enum DOCUMENT_TYPES | yes | | C |
| fileUrl | String | yes | opaque, never logged | C |
| fileName | String | yes | | C |
| status | String enum DOCUMENT_STATUSES | yes | default `pending` | C creates, A decides |
| rejectionReason | String | - | required when `rejected`, forbidden otherwise | A |
| reviewedAt | Date | - | | A |
| reviewedBy | ObjectId (staffs) | - | | A |

Indexes: `{ applicationId: 1, documentType: 1 }`. `{ providerId: 1 }`.

A rejected document does not change the application status. The provider uploads a new document of the same type. Old rejected rows stay as history.

### 4.8 interviews (collection `interviews`)

The interview of a provider application. Created and managed by the Admin API. The Client API only reads it (to show the provider the date and link or place).

| Field | Type | Req | Rules | W |
|---|---|---|---|---|
| applicationId | ObjectId (providerapplications) | yes | | A |
| interviewType | String enum ASSESSMENT_TYPES | yes | | A |
| scheduledAt | Date | yes | | A |
| meetingUrl | String | - | https link. Required when online | A |
| location | String | - | 3 to 300 characters. Required when offline | A |
| description | String | - | up to 1000 characters | A |
| status | String enum ASSESSMENT_STATUSES | yes | default `scheduled` | A |
| result | String enum ASSESSMENT_RESULTS | yes | default `pending`. Set once, only when `completed` | A |
| notes | String | - | up to 2000 characters. For staff only. The Client API must never return it | A |
| reviewedBy | ObjectId (staffs) | - | last staff who changed it | A |

Indexes: `{ applicationId: 1 }`. `{ status: 1, scheduledAt: 1 }`.

### 4.9 practicalexams (collection `practicalexams`)

Same fields as `interviews`, with `examType` instead of `interviewType`, plus the two fields below. Admin writes it, Client reads it.

| Field | Type | Req | Rules | W |
|---|---|---|---|---|
| applicationId | ObjectId (providerapplications) | yes | | A |
| serviceAccessId | ObjectId (providerserviceaccesses) | - | empty for an exam of the whole application; set for the exam of ONE service | A |
| checklist | Array of `{ item: String, passed: Boolean }` | - | required when `serviceAccessId` is set. Copied from the catalog `practicalChecklist` when the exam is scheduled, with `passed` empty (null) until the examiner marks it | A |
| examType | String enum ASSESSMENT_TYPES | yes | | A |

Other fields: `scheduledAt`, `meetingUrl`, `location`, `description`, `status`, `result`, `notes`, `reviewedBy`: exactly as in 4.8.

Result rule: when `serviceAccessId` is set, the Admin API computes `result` when the exam is completed: `passed` if every checklist item has `passed: true`, otherwise `failed`. It is never typed by hand. An exam without `serviceAccessId` records its result by hand (as built in Step 7).

Indexes: `{ applicationId: 1 }`. `{ serviceAccessId: 1 }`. `{ status: 1, scheduledAt: 1 }`.

### 4.10 professions (collection `professions`)

Reference data. Created by the Admin API (screen or seed). The Client API only reads it.

| Field | Type | Req | Rules | W |
|---|---|---|---|---|
| code | String | yes | lowercase letters, digits and underscore, 3 to 30 characters. Never changes | A, S |
| nameAr | String | yes | 2 to 60 characters | A, S |
| nameEn | String | yes | 2 to 60 characters | A, S |
| requiredDocumentTypes | Array of DOCUMENT_TYPES | yes | 1 to 9 items, no duplicates, must include `national_id` | A, S |
| isActive | Boolean | yes | default true. An inactive profession is hidden from new sign-ups | A, S |

Indexes: `{ code: 1 }` unique.

### 4.11 servicecatalogs (collection `servicecatalogs`)

The list of services providers can ask to offer. Created and edited by the owner or a super-admin in the Admin API. Services are deactivated, never deleted.

| Field | Type | Req | Rules | W |
|---|---|---|---|---|
| code | String | yes | `^[a-z0-9][a-z0-9_-]{2,39}$`. Never changes | A, S |
| nameAr | String | yes | 3 to 100 characters | A, S |
| nameEn | String | yes | 3 to 100 characters | A, S |
| descriptionAr | String | - | up to 1000 characters | A, S |
| descriptionEn | String | - | up to 1000 characters | A, S |
| professionIds | Array of ObjectId (professions) | yes | 1 to 5 items | A, S |
| isActive | Boolean | yes | default true. Inactive items disappear from "available services" only. Cards that already exist stay as they are | A, S |
| requiresPracticalExam | Boolean | yes | default true. When false, an admin may approve the access without an exam | A, S |
| practicalChecklist | Array of String | yes | each item 3 to 200 characters. 1 to 15 items when `requiresPracticalExam` is true, may be empty otherwise | A, S |
| requirements | Array of String | - | 0 to 10 items, each up to 200 characters. Shown to the provider as the conditions of the service (not uploaded documents) | A, S |
| durationOptions | Array of Number | yes | 1 to 6 unique integers, each from 15 to 480 and a multiple of 5, sorted ascending | A, S |
| priceReference | Object `{ min, max }` | - | EGP. `0 < min <= max <= 100000`, at most 2 decimals | A, S |
| eligibility | Object `{ minRating, maxRating }` | - | both optional, each 0 to 5 with at most one decimal. Rule: provider `ratingAvg >= minRating` and `ratingAvg < maxRating`. When both are set, `minRating < maxRating`. A provider with no ratings (`ratingCount` 0) only sees items WITHOUT an eligibility rule. Checked by the Client API when the provider requests the service, never afterwards | A, S |

Indexes: `{ code: 1 }` unique. `{ isActive: 1, professionIds: 1 }`.

### 4.12 providerserviceaccesses (collection `providerserviceaccesses`)

One row per provider and catalog item: the provider's request to offer a service, and its review.

| Field | Type | Req | Rules | W |
|---|---|---|---|---|
| providerId | ObjectId (providerprofiles) | yes | | C |
| catalogId | ObjectId (servicecatalogs) | yes | | C |
| status | String enum ACCESS_STATUSES | yes | default `requested`. See 5.4 | C and A |
| requestedAt | Date | yes | set on every (re-)request | C |
| reviewedAt | Date | - | approve or reject time | A |
| reviewedBy | ObjectId (staffs) | - | | A |
| rejectionReason | String | - | required when `rejected`, forbidden otherwise | A |
| revokedAt | Date | - | | A |
| revokedBy | ObjectId (staffs) | - | | A |
| revocationReason | String | - | required when `revoked`, forbidden otherwise | A |

Indexes: `{ providerId: 1, catalogId: 1 }` unique. `{ status: 1, requestedAt: 1 }`.

Re-request: allowed only for `rejected` or `revoked`, and only 30 days after `reviewedAt` (rejected) or `revokedAt` (revoked). The Client API then sets `status: requested`, sets `requestedAt`, and clears `reviewedAt`, `reviewedBy`, `rejectionReason`, `revokedAt`, `revokedBy`, `revocationReason`. The history stays in the Admin audit log.

### 4.13 services (collection `services`): the service card

Created by the Admin API when an access is approved. The provider completes and publishes it.

| Field | Type | Req | Rules | W |
|---|---|---|---|---|
| providerId | ObjectId (providerprofiles) | yes | | A |
| catalogId | ObjectId (servicecatalogs) | yes | | A |
| serviceAccessId | ObjectId (providerserviceaccesses) | yes | one card per access | A |
| titleAr | String | yes | copy of the catalog `nameAr` when created. Locked | A |
| titleEn | String | yes | copy of the catalog `nameEn` when created. Locked | A |
| description | String | - | up to 1000 characters. Needed to publish | C |
| price | Number | - | EGP, more than 0, at most 2 decimals, inside the catalog `priceReference` when there is one. Needed to publish | C |
| durationMinutes | Number | - | one of the catalog `durationOptions`. Needed to publish | C |
| deliveryMode | String enum DELIVERY_MODES | yes | `home_visit`. Locked | A |
| status | String enum SERVICE_STATUSES | yes | default `draft`. See 5.5 | C and A |
| publishedAt | Date | - | | C |

Indexes: `{ serviceAccessId: 1 }` unique. `{ providerId: 1, status: 1 }`. `{ catalogId: 1, status: 1 }`.

### 4.14 bookings (collection `bookings`): read only for the Admin API

| Field | Type | Req | Rules | W |
|---|---|---|---|---|
| patientId | ObjectId (patientprofiles) | yes | | C |
| providerId | ObjectId (providerprofiles) | yes | | C |
| source | String enum BOOKING_SOURCES | yes | | C |
| serviceId | ObjectId (services) | - | set when source is `service` | C |
| requestId | ObjectId (servicerequests) | - | set when source is `request` | C |
| offerId | ObjectId (offers) | - | set when it comes from an accepted offer | C |
| catalogId | ObjectId (servicecatalogs) | yes | | C |
| deliveryMode | String enum DELIVERY_MODES | yes | | C |
| price | Number | yes | EGP snapshot at booking time | C |
| address | String | yes | snapshot | C |
| scheduledAt | Date | yes | | C |
| durationMinutes | Number | yes | snapshot, used for overlap checks | C |
| status | String enum BOOKING_STATUSES | yes | See 5.7 | C |
| paymentMethod | String enum PAYMENT_METHODS | yes | | C |
| paymentStatus | String enum PAYMENT_STATUSES | yes | | C |
| cancelledBy | String enum CANCELLED_BY | - | | C |
| cancelReason | String | - | | C |
| rejectionReason | String | - | set when the provider rejects | C |
| proposedScheduledAt | Date | - | open time proposal | C |
| proposalExpiresAt | Date | - | | C |
| reminderOneSentAt | Date | - | | C |
| reminderTwoSentAt | Date | - | | C |
| completedAt | Date | - | set when status becomes `completed` | C |

Indexes: `{ status: 1, scheduledAt: -1 }`. `{ providerId: 1, scheduledAt: -1 }`. `{ patientId: 1, scheduledAt: -1 }`. `{ createdAt: -1 }`.

### 4.15 notifications (collection `notifications`)

In-app notifications. Both APIs insert; the Client API shows them and sets `readAt`. Email and SMS are not part of the MVP.

| Field | Type | Req | Rules | W |
|---|---|---|---|---|
| userId | ObjectId (users) | yes | recipient | C and A |
| type | String enum NOTIFICATION_TYPES | yes | | C and A |
| title | String | yes | up to 100 characters | C and A |
| body | String | yes | up to 500 characters | C and A |
| entityType | String enum NOTIFICATION_ENTITY_TYPES | - | | C and A |
| entityId | ObjectId | - | | C and A |
| eventKey | String | - | makes a notification happen only once. See section 8 | C and A |
| readAt | Date | - | | C |

Indexes: `{ userId: 1, readAt: 1, createdAt: -1 }`. `{ eventKey: 1 }` unique when set.

### 4.16 ledgerentries (collection `ledgerentries`): append-only

Every change of a provider's balance. Never updated, never deleted (both APIs block `save` on an existing row and every update and delete operation, like the audit log does). A correction is a new `adjustment` entry.

| Field | Type | Req | Rules | W |
|---|---|---|---|---|
| providerId | ObjectId (providerprofiles) | yes | | C and A |
| type | String enum LEDGER_TYPES | yes | | C and A |
| amount | Number (integer) | yes | PIASTRES, not zero. Positive adds money, negative takes money | C and A |
| balanceAfter | Number (integer) | yes | PIASTRES. The balance right after this entry (from the `$inc` result) | C and A |
| reference | String | - | booking id, top-up id or transfer reference this entry belongs to | C and A |
| reason | String | - | 5 to 300 characters. Required for `adjustment` | A |
| createdBy | ObjectId (staffs) | - | empty for entries made by the system | A |
| idempotencyKey | String | yes | stops the same entry being posted twice. Formats: `welcome:<providerId>`, `topup:<banktopupId>`, `commission:<bookingId>`, `adjustment:<requestId>` | C and A |
| meta | Object `{ bookingPrice, rate }` | - | for `commission`: the booking price in EGP and the rate used | C |

Only `createdAt` exists (no `updatedAt`).

Indexes: `{ idempotencyKey: 1 }` unique. `{ providerId: 1, createdAt: -1 }`. `{ type: 1, createdAt: -1 }`.

### 4.17 banktopups (collection `banktopups`)

A bank transfer from a provider to the platform. The provider says "I transferred X with reference R". An admin matches it with the bank statement and records it. An admin can also record a transfer directly.

| Field | Type | Req | Rules | W |
|---|---|---|---|---|
| providerId | ObjectId (providerprofiles) | yes | | C and A |
| amount | Number (integer) | yes | PIASTRES, at least 20000 (200 EGP) | C and A |
| transferReference | String | yes | 3 to 64 characters, letters, digits, space, `-`, `_`, `/`. Unique | C and A |
| status | String enum TOPUP_STATUSES | yes | default `pending`. See 5.6 | C creates, A decides |
| rejectionReason | String | - | required when `rejected`, forbidden otherwise | A |
| recordedBy | ObjectId (staffs) | - | set when `recorded` | A |
| recordedAt | Date | - | set when `recorded` | A |

Indexes: `{ transferReference: 1 }` unique. `{ status: 1, createdAt: 1 }`. `{ providerId: 1, createdAt: -1 }`.

### 4.18 platformsettings (collection `platformsettings`)

| Field | Type | Req | Rules | W |
|---|---|---|---|---|
| key | String | yes | one of SETTING_KEYS | A, S |
| value | Number | yes | for `commission_rate`: a fraction from 0 to 0.5 (0.10 means 10%), at most 4 decimals | A, S |
| updatedBy | ObjectId (staffs) | - | last staff who changed it | A |

Indexes: `{ key: 1 }` unique. If `commission_rate` does not exist yet, both APIs use 0.10.

### 4.19 Client-only collections

`otpcodes`, `refreshtokens`, `servicerequests`, `offers`, `ratings`: defined only by the Make documentation (OTP_CODE, REFRESH_TOKEN, SERVICE_REQUEST, OFFER, RATING) with no change. The Admin API never reads or writes them.

## 5. State machines

Each change in a state machine is a conditional update (section 2).

### 5.1 Provider application

| From | To | Who | Condition |
|---|---|---|---|
| draft | submitted | C | profile complete and every document type in the profession `requiredDocumentTypes` has a non-rejected document |
| submitted | under_review | A | |
| under_review | interview_required | A | every required document type has an approved document and no document is still pending |
| interview_required | approved | A | every required document type approved, no pending document, an interview `completed` with result `passed`, and no interview or exam still open. Also sets `providerprofiles.isApproved = true` in the same transaction |
| under_review, interview_required | rejected | A | reason of 5 to 500 characters |
| interview_required | rejected | A (automatic) | an interview is recorded as `failed`. Reason "Failed interview" |
| rejected | draft | C | the provider re-applies at any time |

`approved` is final in the MVP. There is no way to withdraw an approval yet.

### 5.2 Document

`pending` to `approved` or `rejected` (A). While the application is `under_review` or `interview_required`, an admin may change an `approved` or `rejected` document to the other value (a changed mind). A new upload is a new row with `pending`.

### 5.3 Patient verification and `identityStatus`

| Event | verification.status | patientprofiles.identityStatus |
|---|---|---|
| patient submits photos (C) | new row `pending` | `pending` |
| admin approves (A) | `verified` | `verified` |
| admin rejects (A) | `rejected` | `rejected` |

The two writes of an admin decision happen in one transaction. After `verified`, the Client API locks `fullName` and `dateOfBirth`.

### 5.4 Provider service access

| From | To | Who | Condition |
|---|---|---|---|
| (none) | requested | C | the provider is approved, the profession matches, the eligibility rule is met |
| requested | in_assessment | A | a practical exam is scheduled for it (happens automatically) |
| requested, in_assessment | approved | A | if `requiresPracticalExam`: a completed exam with result `passed` exists and no exam is still open. Creates the service card in the same transaction |
| requested, in_assessment | rejected | A | reason 5 to 500 characters |
| in_assessment | rejected | A (automatic) | the exam is recorded as failed. Reason "Failed practical exam" |
| approved | revoked | A | reason 5 to 500 characters. Sets the card to `unpublished` in the same transaction. Bookings that already exist continue normally |
| rejected, revoked | requested | C | 30 days after the decision (section 4.12) |

### 5.5 Service card

`draft` to `published` (C, when description, price and duration are valid and the access is `approved`). `published` to `unpublished` and back (C, only while the access is `approved`). `published` or `draft` to `unpublished` (A, when the access is revoked).

### 5.6 Bank top-up

| From | To | Who |
|---|---|---|
| pending | recorded | A (writes the ledger entry and the balance in the same transaction) |
| pending | rejected | A (reason required) |
| (none) | recorded | A (direct record by an admin) |

### 5.7 Booking (the Admin API only reads)

`pending_provider` to `confirmed`, `provider_rejected` or `cancelled`. `confirmed` to `upcoming` or `cancelled`. `upcoming` to `in_progress` or `cancelled`. `in_progress` to `completed`. `completed` to `rated`. All of these are done by the Client API.

## 6. Money rules

- Balances, ledger amounts, top-ups and adjustments are INTEGER PIASTRES (1 EGP = 100 piastres). Field names stay `balance`, `amount`, `balanceAfter`; the unit is piastres.
- Prices (catalog `priceReference`, service `price`, offer price, booking `price`) are EGP numbers with at most 2 decimals. Convert with `Math.round(egp * 100)`.
- Commission is taken when a booking completes (Client API): `commission = Math.round(bookingPricePiastres * rate)`, written as a `commission` ledger entry with `amount = -commission`, `reference = bookingId`, `meta = { bookingPrice, rate }`. The rate is `platformsettings.commission_rate`. The Admin API never takes commission.
- Welcome credit: the Client API writes one `welcome_credit` entry of 5000 piastres (50 EGP) when the provider account is created (`idempotencyKey: welcome:<providerId>`).
- Minimum top-up: 20000 piastres. An adjustment is not zero and its size is at most 1000000 piastres (10000 EGP).
- Balance may become negative (a commission after the balance ran out). A zero or negative balance pauses new accepts and offers (Client API rule).
- Posting an entry (same algorithm in both APIs, always inside a transaction):
  1. `providerprofiles.findOneAndUpdate({ _id: providerId }, { $inc: { balance: amount } }, { returnDocument: 'after', session })`
  2. `ledgerentries.create([{ ..., balanceAfter: updated.balance, idempotencyKey }], { session })`
  3. If step 2 fails with a duplicate `idempotencyKey`, abort: the entry was already posted.
- Nobody ever edits or deletes a ledger entry or `balanceAfter`.

## 7. Transactions and safety

- Multi-document writes use a MongoDB transaction (Atlas supports it). These are: patient decision (verification + profile), application approval (application + `isApproved`), access approval (access + card), access revoke (access + card), top-up record (top-up + ledger + balance), adjustment (ledger + balance), and the Client API's commission.
- Audit log lines and notifications are written AFTER the transaction commits and never break the request.
- Duplicate protection: unique indexes (`transferReference`, `idempotencyKey`, `eventKey`, `serviceAccessId`, `{ providerId, catalogId }`).

## 8. Notifications

- One notification = one row in `notifications`. Titles and bodies are Arabic. They never contain staff names or internal notes.
- `eventKey` makes each event happen once. The Admin API uses `<type>:<entityId>:<decisionTimeMs>` (decision time in milliseconds, the same value stored in `reviewedAt`, `revokedAt` or `recordedAt`). The Client API uses its own keys (for example `booking_reminder:<bookingId>:1`). Inserting a row whose `eventKey` already exists is not an error: ignore it.
- Admin API events: `application_decision`, `document_rejected`, `assessment_scheduled`, `assessment_result`, `service_approved`, `service_rejected`, `service_revoked`, `patient_verification_reviewed`, `top_up_recorded`, `top_up_rejected`, `balance_adjusted`.

## 9. Amendments to the Make documentation

| # | Change | Why |
|---|---|---|
| A-01 | `users` is phone first (phone required, email optional, Google). The old provider-auth SCHEMA.md (email and password) is replaced | Decision 1 of the documentation |
| A-02 | ADR-005 changes: both APIs share one database and this file is the contract. No `/internal` routes and no service token in the MVP. Moved to the backlog | 12-day deadline; one team owns both sides |
| A-03 | Admin references are plain ObjectIds named `reviewedBy`, `revokedBy`, `recordedBy`, `createdBy`, `updatedBy` (documentation: `...ByAdminId`). `decidedAt`, `decidedByAdminId`, `decisionReason` of applications and accesses become `reviewedAt`, `reviewedBy`, `rejectionReason`. The Admin collection is `staffs` with roles owner, super-admin, admin | Names of the code that already exists |
| A-04 | PROFESSION gets `requiredDocumentTypes` and `isActive` | Required documents per profession |
| A-05 | PROVIDER_DOCUMENT `documentType` adds `degree`, `internship`, `syndicate_card`, `bls`, `experience` | Required documents per profession |
| A-06 | SERVICE_CATALOG gets `descriptionAr`, `descriptionEn`, `requiresPracticalExam`, `eligibility`, and is created and edited from the Admin API (Decision 4 changes) | Owner creates services from the dashboard and can target by profession and rating |
| A-07 | ASSESSMENT is stored as two collections, `interviews` and `practicalexams`. Mode values are `online` and `offline` (documentation: video, onsite). `practicalexams` gets `serviceAccessId` and `checklist` | What is already built and tested |
| A-08 | PROVIDER_APPLICATION keeps `professionId` (snapshot) next to `licenseNumber` and `licenseExpiry` | The admin list and the required documents need it |
| A-09 | PROVIDER_PROFILE `balance` is in piastres (documentation said EGP). `ratingAvg` is empty while there are no ratings | The ledger is in piastres |
| A-10 | SERVICE `title` becomes `titleAr` and `titleEn` | The app is bilingual |
| A-11 | NOTIFICATION gets `eventKey`; types add `top_up_rejected` and `balance_adjusted`; entity types add `bank_topup` | Idempotency and two new events |
| A-12 | LEDGER_ENTRY gets `idempotencyKey` and `meta`; `createdByAdminId` becomes `createdBy` | Idempotency and an audit trail for commission |
| A-13 | BANK_TOPUP status adds `rejected` and gets `rejectionReason` | An admin must be able to refuse a transfer that does not match |
| A-14 | BOOKING gets `completedAt` | Reports |
| A-15 | A failed practical exam rejects the service access automatically (Decision 18) | Documentation Decision 18 |
| A-16 | The interview is mandatory for approval, and a failed interview rejects the application automatically (Decisions 17 and 21). Exams of the whole application (Step 7) stay optional | Documentation Decisions 17 and 21 |
| A-17 | The Admin API creates the service card when it approves an access | There is no `/internal` call any more |

## 10. Changelog

- v1 (2026-11-24): first version.
- v2 (2026-11-26): section 4.1, auditlogs gets the index `{ actor: 1, createdAt: -1 }` that the Admin API already declares (admin-only collection: nothing changes for the Client API).
