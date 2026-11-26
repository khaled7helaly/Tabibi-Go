# Tabibi Go Admin API: the guide for the Admin web

Written from the code of `apps/admin/api` (routes, validators, services) and from `docs/database/SCHEMA.md`
(schemaVersion 2). If this guide and the code ever disagree, the code is right and this file must be fixed.

## 1. Overview

- Base URL: `https://<admin-api-host>/api/v1` (locally `http://localhost:3000/api/v1`). JSON in, JSON out.
- In the browser the web calls `/api/...` on its OWN origin and Vercel rewrites it to the API (see
  `docs/DEPLOY-ADMIN.md`), so the refresh cookie stays first-party.
- All dates are UTC ISO strings (`2026-11-24T22:00:00.000Z`), except the report ranges, which are Egypt dates
  `YYYY-MM-DD` (section 4).

Answer envelopes:

| Kind | Shape |
|---|---|
| One item | `{ "status": "success", "data": { "<item>": { ... } } }` |
| A list | `{ "status": "success", "results": 20, "total": 57, "page": 1, "data": { "<plural>": [ ... ] } }` |
| An error | `{ "status": "fail", "message": "...", "code": "NOT_READY_TO_APPROVE", "details": ["exam_not_passed"] }` |

- `code` and `details` appear only on errors that have them. `status` is `fail` for 4xx and `error` for 5xx.
  In production an unexpected error answers 500 `Something went wrong!` and nothing else.
- Pagination: `?page=1&limit=20`; default 20, at most 100. Every list has a stable order (a tie-breaker on `_id`).
- A malformed id anywhere in a URL answers 400 `Invalid _id: <value>.`; an unknown one 404.
- A state change that loses a race against another staff member answers 409
  `Someone else changed this just now. Reload it and try again.` (reload the item and show it again).

| Status | Meaning here |
|---|---|
| 200 / 201 | done / created |
| 400 | bad input, or the action is not allowed in the current state (the message says which) |
| 401 | not logged in, the access token expired or was replaced, or the session ended (log in or refresh) |
| 403 | logged in but not allowed: role, permission, or a wrong current password |
| 404 | not found |
| 409 | duplicate (code, transfer reference, request id) or a lost race |
| 413 | body larger than 10 kb |
| 429 | too many requests, a locked login, or locked two-factor |

## 2. Authentication

| Step | Request | Answer |
|---|---|---|
| Login | `POST /auth/login` `{ email, password }` | without two-factor: 200 `{ token, data: { staff } }` + refresh cookie. With two-factor on: 200 `{ mfaRequired: true, mfaToken }`. Owner / super-admin without two-factor yet: 200 `{ mfaSetupRequired: true, mfaToken }` |
| Second step | `POST /auth/mfa/verify` `{ mfaToken, code }` or `{ mfaToken, recoveryCode }` | 200 `{ token, data: { staff } }` + refresh cookie |
| First setup (owner, super-admin) | `POST /auth/mfa/enroll/start` `{ mfaToken }` then `POST /auth/mfa/enroll/confirm` `{ mfaToken, code }` | start: `{ data: { secret, otpauthUrl, expiresAt } }` (draw the QR from otpauthUrl). confirm: 200 session + `data.recoveryCodes` (show ONCE) |
| Renew the access token | `POST /auth/refresh` (no body, the cookie is sent) | 200 `{ token }` + a NEW refresh cookie. Every refusal is 401 and deletes the cookie |
| Who am I | `GET /auth/me` | `{ data: { staff } }` |
| Logout | `POST /auth/logout`, `POST /auth/logout-all` | 200, the cookie is deleted |
| My devices | `GET /auth/sessions`, `DELETE /auth/sessions/:id` | each session has `current`, `endsAt`, `lastUsedAt` |
| Change password | `PATCH /auth/change-password` `{ currentPassword, newPassword, newPasswordConfirm }` | 200 with a fresh session; every other device is logged out |
| Own two-factor | `POST /auth/mfa/setup` `{ currentPassword }`, `POST /auth/mfa/enable` `{ code }`, `POST /auth/mfa/disable` `{ currentPassword, code | recoveryCode }`, `POST /auth/mfa/recovery-codes` `{ currentPassword, code }` | enable answers the recovery codes once and a fresh session. Owner and super-admin cannot disable it (403) |

- The access token is a JWT that lives 5 minutes. Send it as `Authorization: Bearer <token>` on every request.
  On 401 `Your access token has expired. Refresh it to get a new one.` (or `... replaced by a newer one ...`) call
  `POST /auth/refresh` once with `credentials: 'include'`, then repeat the request. Any other 401 means: log in again.
- The refresh token is only in an HttpOnly cookie: `__Host-refreshToken` (Secure, SameSite=Strict, Path=/) in
  production, `refreshToken` (Path=/api/v1/auth) locally. JavaScript can never read it. It rotates on every refresh;
  an old one coming back ends the whole session (reuse detection).
- Session limits follow the CURRENT role: owner idle 15 min / at most 8 h; super-admin 15 min / 12 h; admin
  30 min / 12 h. A refresh alone is not activity: an idle tab still expires.
- `mfaToken` lives 5 minutes (login) or 10 minutes (setup). 5 wrong codes lock two-factor for 15 minutes (429).
  5 wrong passwords lock the login for 15 minutes (429).
- Routes that ask for `currentPassword` again (403 `Your current password is incorrect` when wrong, 400
  `Please provide your currentPassword` when missing): change password, own two-factor setup / disable / new
  recovery codes, every staff change, service access revoke, recording a top-up (both kinds), adjustments, and the
  commission change.

## 3. Roles and permissions

- Roles: `owner` > `super-admin` > `admin`. There is exactly one owner. A staff member acts only on staff with a
  strictly lower role and gives only roles lower than their own and permissions they hold themselves.
- The owner has every area. Others have only the areas given to them (`staff.permissions`).

| Area (permission) | Opens |
|---|---|
| `providers` | provider applications, documents, interviews, application exams, the providers and assessments dashboard sections |
| `patients` | patient verifications, patients |
| `services` | service catalog (read), service accesses, service cards |
| `bookings` | bookings |
| `reports` | reports |
| `balance` | balances, ledger, top-ups |
| `commission` | the commission rate |

| Action | owner | super-admin | admin |
|---|---|---|---|
| Staff list and changes (`/staff`) | yes | yes (admins only) | no |
| Audit log | yes | no | no |
| Professions: read / create and edit | yes / yes | yes / yes | yes / no |
| Catalog: read (with `services`) / create, edit, activate, deactivate | yes / yes | with permission / yes | with permission / no |
| Service access revoke | yes | yes (with `services`) | no |
| Adjustments, reconciliation | yes | yes (with `balance`) | no |
| Commission change | yes | yes (with `commission`) | no |
| Everything else | yes | with the permission | with the permission |

## 4. Money and time

- PIASTRES (integers, 1 EGP = 100): `balance`, ledger `amount` and `balanceAfter`, top-up `amount`, adjustments,
  report fields ending in `Piastres`. A request amount must be a JSON integer (`"20000"` or `200.5` is 400).
- EGP (up to 2 decimals): catalog `priceReference`, card `price`, booking `price`, report fields ending in `Egp`.
- The commission rate is a fraction: `0.1` means 10%.
- Reports and the bookings `from` / `to` filters take Egypt dates `YYYY-MM-DD`; `to` includes that whole day.

## 5. Limits of the provider review

Documents are checked with the issuing bodies (Ministry of Health, syndicates) and previous workplaces are called
BY HAND by the admin. The system only records each approve or reject decision, and the result of the call goes in
the staff-only `notes` of the interview (never sent to the provider, never in the audit log).

## 6. Endpoints by area

Every route below needs `Authorization: Bearer` unless it says public. "Password" means the body also needs
`currentPassword`.

### 6.1 Staff (`/staff`, owner and super-admin)

| Method and path | Body or query | Success | Errors |
|---|---|---|---|
| `GET /staff` | `status=active` (default) \| `inactive` \| `all`, `page`, `limit` | `{ results, page, data: { staff: [...] } }` newest first, only roles below yours | 400 `status must be active, inactive or all` |
| `POST /staff` (password) | `name, email, password, passwordConfirm, role` (default `admin`), `permissions` (default `[]`) | 201 `{ data: { staff } }` | 400 `permissions must be an array of: ...`, `Invalid role. Allowed roles: ...`, validation; 403 `You can only give roles lower than your own`, `You cannot give permissions you do not have: ...`; 400 duplicate email |
| `GET /staff/:id` | | `{ data: { staff } }` | 404 `No staff found with that ID`; 403 `You can only manage staff with a lower role than yours` |
| `PATCH /staff/:id/permissions` (password) | `permissions` | `{ data: { staff } }` | as above |
| `PATCH /staff/:id/role` (password) | `role` | `{ data: { staff } }` | as above |
| `PATCH /staff/:id/deactivate` (password) | | logs them out everywhere | |
| `PATCH /staff/:id/reactivate` (password) | | | 400 `This staff account is already active` |
| `PATCH /staff/:id/mfa/reset` (password) | | two-factor off, sessions ended | 400 `Two-factor authentication is not on for this account` |

`staff` object: `_id, name, email, role, permissions, mfaEnabled, active (lists), lastLoginAt, createdBy, createdAt`.
Never a password, hash or lock field.

### 6.2 Audit log (`GET /audit-logs`, owner only)

Query `action=<AUDIT_ACTIONS value>`, `actor=<staffId>`, `page`, `limit`. Newest first. Each log:
`action, actor { name, email, role }, target (a short summary: name/email/role, or status, documentType, fileName, code), targetModel, meta, ip, userAgent, createdAt`.
`meta` never holds a password, token, note, link, phone number or transfer reference.

### 6.3 Provider review (`/provider-applications`, permission `providers`)

| Method and path | Body or query | Success | Errors |
|---|---|---|---|
| `GET /` | `status=all` (default) or a status except draft, `professionId`, `page`, `limit` | queue, oldest submitted first; each item has `providerId { fullName, photoUrl, userId { email, phone, ... } }`, `verification`, `readyToApprove` | 400 `status must be all or one of: ...`, `professionId must be a valid id` |
| `GET /:id` | | `{ data: { application, profession, requiredDocuments, verification, blockers, documents, interviews, practicalExams, serviceAccesses, serviceAccessCounts } }` | 404 `No application found with that ID` (drafts are hidden) |
| `PATCH /:id/start-review` | | submitted to under_review | 400 `Cannot start reviewing an application that is <status>. It must be submitted.` |
| `PATCH /:id/require-interview` | | under_review to interview_required | 400 `Documents must be complete before an interview`, code `DOCUMENTS_NOT_APPROVED`, details `document_missing:<type>`, `document_pending:<type>`, `profession_missing` |
| `PATCH /:id/approve` | | interview_required to approved (one transaction with `isApproved`) | 400 `Schedule and pass the interview first`; 400 `This application cannot be approved yet`, code `NOT_READY_TO_APPROVE`, details = blockers |
| `PATCH /:id/reject` | `rejectionReason` 5 to 500 | rejected | 400 `rejectionReason is required (5 to 500 characters)` |
| `PATCH /:id/documents/:docId/approve` and `/reject` (`rejectionReason`) | | `{ data: { document } }` | 400 `Documents can only be reviewed while the application is under_review or interview_required (it is <status>)`, `This document is already <status>`; 404 `No document found with that ID in this application` |
| `POST /:id/interviews` and `/:id/exams` | `interviewType` / `examType` (`online` \| `offline`), `scheduledAt` (future, within 180 days), `meetingUrl` (https, online), `location` (3 to 300, offline), `description` | 201 `{ data: { interview } }` / `{ practicalExam }` | 400 `Interviews and practical exams can only be changed while the application is interview_required (it is <status>)`, `scheduledAt must be in the future`, `An online interview needs a meetingUrl that starts with https://` |
| `PATCH /:id/interviews/:itemId` and `/:id/exams/:itemId` | any of `status` (`completed` \| `cancelled`), `result` (`passed` \| `failed`), `notes` (staff only, up to 2000) | the item | 400 `This interview cannot be completed before its scheduled time`, `A result can only be recorded for a completed interview`, `The result was already recorded (...)`. A FAILED interview also rejects the application (`Failed interview`) |
| `POST /:id/interviews/:itemId/reschedule` (and exams) | the schedule fields to change, `scheduledAt` required | 201 `{ interview, previous }`; the old one becomes `rescheduled` | 400 `Only a scheduled interview can be rescheduled (...)` |

Blockers: `profession_missing`, `document_missing:<type>`, `document_pending:<type>`, `interview_not_passed`,
`assessment_open`. Verification stages (`identity`, `license`, `experience`, `skills`): `verified`, `pending`,
`rejected`. The exam of a service is not here (404): it lives under `/service-accesses`.

### 6.4 Professions (`/professions`, any staff reads; owner and super-admin write)

| Method and path | Body or query | Success | Errors |
|---|---|---|---|
| `GET /` | `active=all` (default) \| `true` \| `false` | `{ results, total, data: { professions } }` sorted by nameEn | 400 `active must be true, false or all` |
| `GET /:id` | | `{ data: { profession } }` | 404 `No profession found with that ID` |
| `POST /` | `code` (`^[a-z0-9_]{3,30}$`), `nameAr`, `nameEn` (2 to 60), `requiredDocumentTypes` (1 to 9 distinct, must include `national_id`) | 201 | 409 `A profession with this code already exists`; 400 messages name the field |
| `PATCH /:id` | any of `nameAr, nameEn, requiredDocumentTypes, isActive` | 200 | 400 `code cannot be changed`, `Send at least one of: ...`, `isActive must be true or false` |

### 6.5 Dashboard (`GET /dashboard`, any staff)

`{ data: { generatedAt, sections: { ... } } }`. A section the staff may not see is absent; a section that failed is
`{ unavailable: true }`.

| Section | Who sees it | Shape |
|---|---|---|
| `providers` | `providers` | `applications { submitted, under_review, interview_required, approved, rejected }, pendingDocuments, oldestWaitingSubmittedAt` |
| `assessments` | `providers` | `upcoming [{ kind, id, applicationId, providerName, scheduledAt, type }]` (next 7 days, max 10), `overdue` |
| `patients` | `patients` | `pendingVerifications, oldestPendingAt, verifiedTotal, rejectedTotal` (patients by their latest decision) |
| `services` | `services` | `catalogActive, catalogInactive, accessOpen { requested, inAssessment }, oldestOpenRequestedAt, approvedTotal, publishedCards, upcomingExams [{ id, serviceAccessId, providerName, serviceName, scheduledAt, type }], overdueExams` |
| `balance` | `balance` | `pendingTopups, oldestPendingTopupAt, pendingTopupsAmount (piastres), providersZeroOrNegative` |
| `commission` | `commission` | `rate, percent` |
| `bookings` | `bookings` | `open { pending_provider, confirmed, upcoming, in_progress }, completedLast7Days, cancelledLast7Days, staleOpen` |
| `staff` | owner, super-admin | `total, active, byRole { owner, super-admin, admin }` |
| `operations` | everyone | `latest [{ action, targetModel, target, createdAt, actor { name, role } }]` (the owner: everyone's 10 latest; others: their own) |

### 6.6 Patient verifications and patients (permission `patients`)

| Method and path | Body or query | Success | Errors |
|---|---|---|---|
| `GET /patient-verifications` | `status=pending` (default) \| `verified` \| `rejected` \| `all` | oldest first: `id, status, createdAt, reviewedAt, reviewedBy, patient { id, fullName, gender, age, governorate }, totalSubmissions` (no photo links) | 400 `status must be pending, verified, rejected or all` |
| `GET /patient-verifications/:id` | | `verification { idDocumentUrl, selfieUrl, ... }, patient { id, fullName, dateOfBirth, gender, location { governorate, area }, identityStatus }, user { phoneMasked, isActive }, history [...]` | 404 `No verification found with that ID` |
| `PATCH /patient-verifications/:id/approve` | | pending to verified (one transaction with `identityStatus`) | 400 `This submission is already <status>`; 409 |
| `PATCH /patient-verifications/:id/reject` | `rejectionReason` 5 to 500 | pending to rejected | as above |
| `GET /patients` | `identityStatus=all` (default) or a value | newest first: `id, fullName, gender, governorate, identityStatus, createdAt, user { phoneMasked, isActive }` | 400 `identityStatus must be all or one of: ...` |
| `GET /patients/:id` | | the list fields + `dateOfBirth, location { governorate, area }, verifications` (last 5) | 404 `No patient found with that ID` |

Never: health information, the full address, a full phone number.

### 6.7 Service catalog (`/service-catalog`; read with `services`, write: owner and super-admin)

| Method and path | Body or query | Success | Errors |
|---|---|---|---|
| `GET /` | `professionId`, `isActive=all` \| `true` \| `false`, `q` (name prefix, Arabic or English, up to 50) | newest first, `{ catalogItems }`, each with `professions [{ id, code, nameAr, nameEn }]` | 400 per field |
| `GET /:id` | | `{ data: { catalogItem } }` | 404 `No service found with that ID` |
| `POST /` | `code` (`^[a-z0-9][a-z0-9_-]{2,39}$`), `nameAr`, `nameEn` (3 to 100), `descriptionAr/En` (up to 1000), `professionIds` (1 to 5 distinct, existing and active), `requiresPracticalExam` (default true), `practicalChecklist` (each 3 to 200; 1 to 15 items when the exam is required), `requirements` (0 to 10, up to 200), `durationOptions` (1 to 6 distinct minutes, 15 to 480, multiples of 5; stored sorted), `priceReference { min, max }` (EGP, 0 < min <= max <= 100000, 2 decimals), `eligibility { minRating, maxRating }` (0 to 5, one decimal, min < max) | 201, starts active | 409 `A service with this code already exists`; 400 names the field |
| `PATCH /:id` | any editable field; `null` removes `priceReference` or `eligibility` | 200 | 400 `code cannot be changed`; `isActive` is ignored (use the two routes below) |
| `PATCH /:id/activate`, `/deactivate` | | 200 | 400 `This service is already active` / `inactive` |

### 6.8 Service accesses and cards (permission `services`)

| Method and path | Body or query | Success | Errors |
|---|---|---|---|
| `GET /service-accesses` | `status=open` (default: requested + in_assessment) \| a status \| `all`, `catalogId`, `providerId` | open: oldest request first; others: last change first. `id, status, requestedAt, reviewedAt, revokedAt, provider { id, fullName, ratingAvg, ratingCount, profession }, catalog { ... }, latestExam` | 400 per field |
| `GET /service-accesses/:id` | | `access, provider, catalog, exams [...with checklist and notes], card, blockers, readyToApprove` | 404 `No service request found with that ID` |
| `POST /service-accesses/:id/exams` | `examType`, `scheduledAt` (with a timezone, at least 5 minutes ahead), `meetingUrl` / `location`, `description` | 201 `{ practicalExam }`, the access becomes in_assessment | 400 `This service does not need a practical exam`, `An exam is already scheduled for this request`, `This request is already <status>` |
| `PATCH /service-accesses/:id/exams/:examId` | any schedule field | 200, still scheduled | 400 `This exam is already <status>` |
| `PATCH .../exams/:examId/complete` | `checklist` (one boolean per item, in order), `notes` | `{ practicalExam, access }`; passed = every item true; failed also rejects the access (`Failed practical exam`) | 400 `checklist must have exactly N true / false values ...` |
| `PATCH .../exams/:examId/cancel` | | cancelled; the access stays in_assessment | 400 `This exam is already <status>` |
| `PATCH /service-accesses/:id/approve` | | `{ access { id, status }, card { id, status } }` (the draft card is created, or the old one kept) | 400 `This request cannot be approved yet`, code `NOT_READY_TO_APPROVE`, details `catalog_inactive`, `provider_not_approved`, `profession_mismatch`, `exam_not_passed`, `assessment_open` |
| `PATCH /service-accesses/:id/reject` | `rejectionReason` | rejected, open exams cancelled | |
| `PATCH /service-accesses/:id/revoke` (owner, super-admin, password) | `revocationReason` | revoked, the card unpublished | 400 `This request is already <status>` |
| `GET /service-cards` | `status=all` \| `draft` \| `published` \| `unpublished`, `catalogId`, `providerId` | newest first: `id, titleAr, titleEn, status, price, durationMinutes, publishedAt, provider, catalog` (read only) | 400 per field |

### 6.9 Balance (`/balance`, permission `balance`)

| Method and path | Body or query | Success | Errors |
|---|---|---|---|
| `GET /balance/providers` | `state=all` \| `zero_or_negative` \| `positive`, `q` (name prefix) | lowest balance first: `provider { id, fullName, isApproved, profession }, balance` | 400 per field |
| `GET /balance/providers/:providerId` | | `provider, balance, pendingTopups, lastEntries` (10 newest) | 404 `Provider not found` |
| `GET /balance/ledger` | `providerId`, `type`, `from`, `to` (ISO with a timezone; from before to) | newest first: `id, provider, type, amount, balanceAfter, reference, reason, createdBy, meta, createdAt` | 400 `from must be a date and time with a timezone ...`, `from must be before to` |
| `GET /balance/top-ups` | `status=pending` (default) \| `recorded` \| `rejected` \| `all`, `providerId` | pending oldest first: `id, status, amount, transferReference, createdAt, recordedAt, recordedBy, rejectionReason, provider { id, fullName, balance }` | |
| `GET /balance/top-ups/:id` | | `{ topup }` | 404 `No top-up found with that ID` |
| `POST /balance/top-ups` (password) | `providerId, amount (20000 to 100000000), transferReference` | 201 `{ topup, balanceAfter }` | 404 `Provider not found`; 409 `This transfer reference is already used` |
| `PATCH /balance/top-ups/:id/record` (password) | optional `amount` (the corrected one) | `{ topup, balanceAfter }` | 400 `This top-up is already <status>` |
| `PATCH /balance/top-ups/:id/reject` | `rejectionReason` | `{ topup }` (reject only a transfer that does not exist or does not match: a wrong amount is recorded with the corrected amount) | as above |
| `POST /balance/providers/:providerId/adjustments` (owner, super-admin, password) | `amount` (not 0, up to 1000000 either way), `reason` (5 to 300), `requestId` (8 to 64 of `A-Za-z0-9_-`, new each time) | 201 `{ entry, balanceAfter }`; the balance may go negative | 409 `This adjustment was already posted` |
| `GET /balance/reconciliation` (owner, super-admin) | | `{ checkedProviders, ok, mismatchCount, mismatches [...] }` | |

### 6.10 Commission (`/commission`, permission `commission`)

| Method and path | Body | Success | Errors |
|---|---|---|---|
| `GET /commission` | | `{ rate, percent, source: setting \| default, updatedAt, updatedBy }` (default 0.1) | |
| `PATCH /commission` (owner, super-admin, password) | `rate` (0 to 0.5, 4 decimals) | `{ rate, previousRate }` | 400 `rate must be a number from 0 to 0.5 ...`, `The rate is already <rate>` |

A new rate applies only to bookings that complete after the change.

### 6.11 Bookings (`/bookings`, permission `bookings`, read only)

| Method and path | Query | Success | Errors |
|---|---|---|---|
| `GET /bookings` | `status` (a value or `all`), `source`, `paymentStatus`, `providerId`, `patientId`, `catalogId`, `from` / `to` (Egypt dates on scheduledAt), `sort=created_desc` (default) \| `scheduled_asc` \| `scheduled_desc` | `id, status, source, scheduledAt, durationMinutes, price (EGP), paymentStatus, createdAt, completedAt, cancelledBy, patient, provider, catalog` | 400 with the allowed values |
| `GET /bookings/:id` | | the list fields + `deliveryMode, paymentMethod, cancelReason, rejectionReason, proposedScheduledAt, proposalExpiresAt, reminderOneSentAt, reminderTwoSentAt, serviceId, requestId, offerId, service, patient { phoneMasked }, provider { phoneMasked }, commissionEntry` | 404 `No booking found with that ID` |

The booking address is never returned. There is no cancel or refund (the rules are not decided yet).

### 6.12 Reports (`/reports`, permission `reports`, read only)

Query: `from`, `to` (Egypt dates, default the last 30 days, at most 366 days), `groupBy=day` (default, up to 92
days) \| `month` for the series, `limit` (1 to 20, default 10) for the top lists. Every answer echoes `from`, `to`.

| Path | Answer |
|---|---|
| `/overview` | `bookings { created, byStatus (8 statuses), completedValueEgp }, money { commissionPiastres, topUps { count, amountPiastres }, adjustmentsNetPiastres }, people { newPatients, newProviders, applicationsApproved }, catalog { activeCatalogItems, publishedCards }` |
| `/bookings` | `groupBy, series [{ period, total, byStatus }]` (no gaps) |
| `/revenue` | `groupBy, series [{ period, commissionPiastres, topUpsPiastres, adjustmentsNetPiastres, commissionCount }], totals` |
| `/top-services` | `services [{ catalog, bookings, valueEgp }]` |
| `/top-providers` | `providers [{ provider { id, fullName }, bookings, valueEgp }]` |

Errors: 400 `from must not be after to`, `The range is at most 366 days`,
`Use groupBy=month for ranges longer than 92 days`, `from must be a date written YYYY-MM-DD (Egypt time)`,
`limit must be a whole number from 1 to 20`. An empty range answers zeros.

## 7. Enums (`apps/admin/api/src/constants`)

| Name | Values |
|---|---|
| ROLES | owner, super-admin, admin |
| PERMISSIONS | providers, patients, services, bookings, reports, balance, commission |
| APPLICATION_STATUSES | draft, submitted, under_review, interview_required, approved, rejected |
| DOCUMENT_TYPES | national_id, degree, internship, license, syndicate_card, bls, experience, certificate, other |
| DOCUMENT_STATUSES | pending, approved, rejected |
| ASSESSMENT_TYPES / STATUSES / RESULTS | online, offline / scheduled, completed, cancelled, rescheduled / pending, passed, failed |
| GENDERS | male, female |
| IDENTITY_STATUSES | none, pending, verified, rejected |
| VERIFICATION_STATUSES | pending, verified, rejected |
| ACCESS_STATUSES | requested, in_assessment, approved, rejected, revoked |
| SERVICE_STATUSES | draft, published, unpublished |
| LEDGER_TYPES | welcome_credit, top_up, commission, adjustment |
| TOPUP_STATUSES | pending, recorded, rejected |
| BOOKING_SOURCES / STATUSES | service, request / pending_provider, confirmed, upcoming, in_progress, completed, rated, provider_rejected, cancelled |
| PAYMENT_METHODS / STATUSES | cash / unpaid, paid_cash |
| CANCELLED_BY | patient, provider, system |
| AUDIT_ACTIONS | see `constants/audit.js` (login.*, mfa.*, staff.*, application.*, document.*, interview.*, exam.*, profession.*, patient_verification.*, catalog.*, service_exam.*, service_access.*, bank_topup.*, balance.adjusted, commission.rate_changed) |

## 8. Notifications the Admin API creates (rows in `notifications`, after the decision is saved)

| Type (variant) | Created when |
|---|---|
| `application_decision` (approved, rejected) | an application is approved or rejected |
| `document_rejected` | a document is rejected |
| `assessment_scheduled` (interview, exam, exam_cancelled) | an interview or exam is scheduled, rescheduled or changed; a service exam is cancelled |
| `assessment_result` (interview_passed, interview_failed, exam_passed, exam_failed) | a result is recorded (a failed interview also says the application was rejected) |
| `patient_verification_reviewed` (verified, rejected) | an identity submission is decided |
| `service_approved`, `service_rejected`, `service_revoked` | a service access is approved, rejected or revoked |
| `top_up_recorded`, `top_up_rejected` | a top-up is recorded (both kinds) or rejected |
| `balance_adjusted` (credit, debit) | an adjustment is posted |

## 9. Index of every route

Order of middlewares: `protect` checks the login, then the role / permission guard, the `:id` check, the rate
limit and password check where they apply, the input validator, then the controller.

| Method | Path | Middlewares in order |
|---|---|---|
| GET | /health | public |
| POST | /auth/login | loginLimiter, validator |
| POST | /auth/mfa/verify | mfaLimiter |
| POST | /auth/mfa/enroll/start | mfaLimiter |
| POST | /auth/mfa/enroll/confirm | mfaLimiter |
| POST | /auth/refresh | checkOrigin (cookie) |
| GET | /auth/me | protect |
| PATCH | /auth/change-password | protect, reauthLimiter, reauthenticate, validator |
| POST | /auth/logout | protect |
| POST | /auth/logout-all | protect |
| GET | /auth/sessions | protect |
| DELETE | /auth/sessions/:id | protect, id |
| POST | /auth/mfa/setup | protect, reauthLimiter, reauthenticate |
| POST | /auth/mfa/enable | protect, mfaLimiter |
| POST | /auth/mfa/disable | protect, reauthLimiter, reauthenticate |
| POST | /auth/mfa/recovery-codes | protect, reauthLimiter, reauthenticate |
| GET | /staff | protect, restrictTo(owner, super-admin), validator |
| POST | /staff | protect, restrictTo(owner, super-admin), reauthLimiter, reauthenticate, validator |
| GET | /staff/:id | protect, restrictTo(owner, super-admin), id |
| PATCH | /staff/:id/permissions, /role | protect, restrictTo(owner, super-admin), id, reauthLimiter, reauthenticate, validator |
| PATCH | /staff/:id/deactivate, /reactivate, /mfa/reset | protect, restrictTo(owner, super-admin), id, reauthLimiter, reauthenticate |
| GET | /audit-logs | protect, restrictTo(owner) |
| GET | /provider-applications | protect, requirePermission(providers), validator |
| GET | /provider-applications/:id | protect, requirePermission(providers), id |
| PATCH | /provider-applications/:id/start-review, /require-interview, /approve | protect, requirePermission(providers), id |
| PATCH | /provider-applications/:id/reject | protect, requirePermission(providers), id, validator |
| PATCH | /provider-applications/:id/documents/:docId/approve | protect, requirePermission(providers), id, docId |
| PATCH | /provider-applications/:id/documents/:docId/reject | protect, requirePermission(providers), id, docId, validator |
| POST | /provider-applications/:id/interviews, /exams | protect, requirePermission(providers), id, validator |
| PATCH | /provider-applications/:id/interviews/:itemId, /exams/:itemId | protect, requirePermission(providers), id, itemId, validator |
| POST | /provider-applications/:id/interviews/:itemId/reschedule, /exams/:itemId/reschedule | protect, requirePermission(providers), id, itemId |
| GET | /professions | protect, validator |
| POST | /professions | protect, restrictTo(owner, super-admin), validator |
| GET | /professions/:id | protect, id |
| PATCH | /professions/:id | protect, id, restrictTo(owner, super-admin), validator |
| GET | /dashboard | protect |
| GET | /patient-verifications | protect, requirePermission(patients), validator |
| GET | /patient-verifications/:id | protect, requirePermission(patients), id |
| PATCH | /patient-verifications/:id/approve | protect, requirePermission(patients), id |
| PATCH | /patient-verifications/:id/reject | protect, requirePermission(patients), id, validator |
| GET | /patients | protect, requirePermission(patients), validator |
| GET | /patients/:id | protect, requirePermission(patients), id |
| GET | /service-catalog | protect, requirePermission(services), validator |
| POST | /service-catalog | protect, requirePermission(services), restrictTo(owner, super-admin), validator |
| GET | /service-catalog/:id | protect, requirePermission(services), id |
| PATCH | /service-catalog/:id | protect, requirePermission(services), id, restrictTo(owner, super-admin), validator |
| PATCH | /service-catalog/:id/activate, /deactivate | protect, requirePermission(services), id, restrictTo(owner, super-admin) |
| GET | /service-accesses | protect, requirePermission(services), validator |
| GET | /service-accesses/:id | protect, requirePermission(services), id |
| POST | /service-accesses/:id/exams | protect, requirePermission(services), id, validator |
| PATCH | /service-accesses/:id/exams/:examId | protect, requirePermission(services), id, examId, validator |
| PATCH | /service-accesses/:id/exams/:examId/complete | protect, requirePermission(services), id, examId, validator |
| PATCH | /service-accesses/:id/exams/:examId/cancel | protect, requirePermission(services), id, examId |
| PATCH | /service-accesses/:id/approve | protect, requirePermission(services), id |
| PATCH | /service-accesses/:id/reject | protect, requirePermission(services), id, validator |
| PATCH | /service-accesses/:id/revoke | protect, requirePermission(services), id, restrictTo(owner, super-admin), reauthLimiter, reauthenticate, validator |
| GET | /service-cards | protect, requirePermission(services), validator |
| GET | /balance/providers | protect, requirePermission(balance), validator |
| GET | /balance/providers/:providerId | protect, requirePermission(balance), providerId |
| POST | /balance/providers/:providerId/adjustments | protect, requirePermission(balance), providerId, restrictTo(owner, super-admin), reauthLimiter, reauthenticate, validator |
| GET | /balance/ledger | protect, requirePermission(balance), validator |
| GET | /balance/top-ups | protect, requirePermission(balance), validator |
| POST | /balance/top-ups | protect, requirePermission(balance), reauthLimiter, reauthenticate, validator |
| GET | /balance/top-ups/:id | protect, requirePermission(balance), id |
| PATCH | /balance/top-ups/:id/record | protect, requirePermission(balance), id, reauthLimiter, reauthenticate, validator |
| PATCH | /balance/top-ups/:id/reject | protect, requirePermission(balance), id, validator |
| GET | /balance/reconciliation | protect, requirePermission(balance), restrictTo(owner, super-admin) |
| GET | /commission | protect, requirePermission(commission) |
| PATCH | /commission | protect, requirePermission(commission), restrictTo(owner, super-admin), reauthLimiter, reauthenticate, validator |
| GET | /bookings | protect, requirePermission(bookings), validator |
| GET | /bookings/:id | protect, requirePermission(bookings), id |
| GET | /reports/overview, /top-services, /top-providers | protect, requirePermission(reports), validator |
| GET | /reports/bookings, /revenue | protect, requirePermission(reports), validator |

Every `/api` request also goes through helmet, CORS, the global limiter (300 per 10 minutes per IP) and the 10 kb
JSON body limit. In total: 85 endpoints.
