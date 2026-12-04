# What the Client API must do so the Admin API works

Give this page to whoever builds `apps/client/api`, together with `docs/database/SCHEMA.md` (the contract). Every
item is something the Admin API already relies on.

## 1. Accounts
- [ ] The Client API creates `users` and the patient / provider profiles.
- [ ] Creating a provider account also posts the `welcome_credit` ledger entry of 5000 piastres with the posting
      algorithm of SCHEMA.md section 6 (`$inc` on the balance + ledger insert, one transaction,
      `idempotencyKey: welcome:<providerId>`).

## 2. Patient identity
- [ ] A submission creates a `patientverifications` row with status `pending` AND sets `patientprofiles.identityStatus`
      to `pending`, in the same transaction.
- [ ] Only one pending submission per patient (the partial unique index enforces it: handle the duplicate error).
- [ ] `fullName` and `dateOfBirth` are locked once `identityStatus` is `verified`.
- [ ] The Client API never sets `identityStatus` to `verified` or `rejected` (only the admin decision does).

## 3. Provider application
- [ ] The `professionId` is copied on the application when it is submitted.
- [ ] Submit only when every type in the profession's `requiredDocumentTypes` has a document that is not rejected.
- [ ] A rejected application goes back to `draft` when the provider applies again.
- [ ] A rejected document is replaced by a NEW document row (the old one stays as history).
- [ ] The Client API never changes the status of documents, interviews or exams.

## 4. Interviews and practical exams
- [ ] Read only. Never return the `notes` field of either (staff only).

## 5. Service access
- [ ] A request only when the provider is approved, the catalog item is active, the profession is in its
      `professionIds`, and the eligibility rule is met: `ratingAvg >= minRating` and `ratingAvg < maxRating`; a provider
      with no ratings (`ratingCount` 0) only sees items WITHOUT an eligibility rule.
- [ ] One row per provider and catalog item (unique index).
- [ ] Re-request only 30 days after the rejection (`reviewedAt`) or revocation (`revokedAt`), clearing `reviewedAt`,
      `reviewedBy`, `rejectionReason`, `revokedAt`, `revokedBy`, `revocationReason` and setting `requestedAt`.

## 6. Service cards
- [ ] Publish only while the access is `approved`, with a description, a price inside the catalog `priceReference`
      (when there is one) and a duration from `durationOptions`.
- [ ] The Admin API sets a card to `unpublished` when it revokes the access: never publish a card whose access is not
      `approved`.

## 7. Bookings
- [ ] The Client API writes every booking field (the Admin API only reads them).
- [ ] On completion: set `completedAt` and, in ONE transaction, post the `commission` entry:
      `amount = -Math.round(price in piastres * rate)`, `rate` = `platformsettings.commission_rate` or 0.10 when the row
      does not exist, `reference` = the booking id, `idempotencyKey: commission:<bookingId>`, `meta { bookingPrice, rate }`.
- [ ] A zero or negative balance pauses new accepts and offers.

## 8. Top-ups
- [ ] Only create a `pending` `banktopups` row (amount at least 20000 piastres, unique `transferReference`).
- [ ] Never touch the ledger or the balance for a top-up: the Admin API records it.

## 9. Notifications
- [ ] Insert your own rows with an `eventKey`; show a user only their own rows; set only `readAt`.
- [ ] Never show staff names or internal notes.

## 10. Never
- [ ] Read or write `staffs`, `sessions`, `mfacredentials` or `auditlogs`.
- [ ] Populate or return `reviewedBy`, `revokedBy`, `recordedBy`, `createdBy` or `updatedBy`.
- [ ] Update or delete a ledger entry.
- [ ] Write `providerprofiles.balance` outside a transaction that also inserts the ledger entry.
- [ ] Add a private index to a shared collection (change SCHEMA.md first).
