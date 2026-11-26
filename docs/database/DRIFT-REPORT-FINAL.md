# Schema drift report (final, Step 17C)

Every model of `apps/admin/api/src/models` compared with `docs/database/SCHEMA.md` on 2026-11-26: collection name,
fields and types, required flags, enums (exactly the values of section 3), defaults, shape validators and indexes
(keys and options). Indexes and enums were compared by a script that reads `Model.schema.indexes()` and every enum
path; fields were compared by reading each model next to its SCHEMA.md table.

| Model | Collection | Matches | What differs / notes |
|---|---|---|---|
| Staff | staffs | yes | section 4.1 |
| Session | sessions | yes | section 4.1 (TTL index on expiresAt) |
| MfaCredential | mfacredentials | yes | section 4.1 |
| AuditLog | auditlogs | yes (after the fix) | the code declares `{ actor: 1, createdAt: -1 }` (added in Step 11); section 4.1 listed only `{ createdAt: -1 }`. **Fixed in SCHEMA.md** (section 4.1 and changelog v2) |
| User | users | yes | email and googleId unique when set (partial `$type: 'string'`) |
| PatientProfile | patientprofiles | yes | `healthInfo` is `select: false`; the age rule (16 or older) is a model validator |
| PatientVerification | patientverifications | yes | the partial unique index (one pending per patient) |
| ProviderProfile | providerprofiles | yes | `balance` is an integer of piastres, default 0 |
| ProviderApplication | providerapplications | yes | `professionId` required once not a draft |
| ProviderDocument | providerdocuments | yes | |
| Interview | interviews | yes | |
| PracticalExam | practicalexams | yes | `checklist` required when `serviceAccessId` is set |
| Profession | professions | yes | |
| ServiceCatalog | servicecatalogs | yes | the cross-field rules (checklist, price, eligibility) are in a pre-validate hook |
| ProviderServiceAccess | providerserviceaccesses | yes | reason rules for rejected and revoked |
| Service | services | yes | the Admin API never writes description, price, durationMinutes or publishedAt |
| Notification | notifications | yes | |
| LedgerEntry | ledgerentries | yes | createdAt only; append-only hooks |
| BankTopup | banktopups | yes | see proposal 1 |
| PlatformSetting | platformsettings | yes | |
| Booking | bookings | yes | the Admin model marks `address` as `select: false` (privacy; the shape is the same) |

`SCHEMA_VERSION` in `apps/admin/api/src/constants/schema.js` equals the `schemaVersion` at the top of SCHEMA.md: 2
(raised from 1 because section 4.1 changed; nothing changes for the Client API). `GET /api/v1/health` shows it.

## Proposals for SCHEMA.md (not applied)

1. `banktopups.recordedBy`: SCHEMA.md says "set when recorded". The model requires `recordedAt` when recorded and
   allows an empty `recordedBy` only for fake seed data. Proposal: write "required when recorded by a staff member" so
   both APIs read it the same way.
2. Indexes for growth (section 12 of `docs/SECURITY-REVIEW-ADMIN.md`): `providerprofiles { balance: 1 }`,
   `bookings { status: 1, completedAt: -1 }`, `ledgerentries { createdAt: -1 }`. Only when the data grows.
