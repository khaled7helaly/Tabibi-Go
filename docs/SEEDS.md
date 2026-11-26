# Seeds of the Admin API

Run them yourself from `apps/admin/api`. They read `config.env` (`MONGO_URI`). The fake-data seeds refuse to run
with `NODE_ENV=production`, touch only their own marked records, and `-- --reset` deletes only those.
Amounts are piastres (20000 = 200 EGP).

## Order

| # | Command | File | Kind |
|---|---|---|---|
| 0 | `npm run seed` | `src/scripts/createOwner.js` | the owner account (production too) |
| 1 | `npm run seed:professions` | `src/scripts/seedProfessions.js` | real reference data (production too) |
| 2 | `npm run seed:catalog` | `src/scripts/seedCatalog.js` | real reference data, PROPOSED: review it first |
| 3 | `npm run seed:providers` | `src/dev-data/seedProviders.js` | fake |
| 4 | `npm run seed:patients` | `src/dev-data/seedPatients.js` | fake |
| 5 | `npm run seed:access` | `src/dev-data/seedServiceAccess.js` | fake |
| 6 | `npm run seed:balance` | `src/dev-data/seedBalance.js` | fake |
| 7 | `npm run seed:bookings` | `src/dev-data/seedBookings.js` | fake |

Reset in the reverse order (7 to 3) with `-- --reset`; every reset also removes what later seeds attached to its
records (bookings and their commission entries), so running one reset alone never leaves broken data behind.

## Each seed

| Seed | Needs | Creates | Reset deletes | Fake patterns |
|---|---|---|---|---|
| createOwner | `OWNER_NAME`, `OWNER_EMAIL` | the only owner, random password printed once | (no reset) | |
| seedProfessions | | `physiotherapist`, `nurse` with their required documents (only if missing) | (no reset: real data) | |
| seedCatalog | the two professions (else `Run npm run seed:professions first`) | the five starter services (only if missing) | (no reset: real data) | |
| seedProviders | the two professions | 4 providers: 3 submitted applications (Youssef without `syndicate_card`) and 1 draft, documents pending | their users, profiles, applications, documents, interviews, exams, notifications | `seed-provider-N@example.com`, `+20101100NNNN` |
| seedPatients | | 6 patients: 3 pending submissions, 1 verified, 1 rejected, 1 rejected then resubmitted | their bookings (commissions given back), verifications, notifications, profiles, users | `seed-patient-N@example.com`, `+20101200NNNN`, photos under `https://example.com/files/seed-patient-N/` |
| seedServiceAccess | the professions and the five catalog codes (else `Run npm run seed:professions and npm run seed:catalog first`) | 4 approved providers and 8 service requests with their exams and cards | their bookings, top-ups and ledger entries, exams, cards, accesses, applications, profiles, users, notifications | `seed-access-provider-N@example.com`, `+20101300NNNN` |
| seedBalance | the 4 providers of seedServiceAccess (else `Run npm run seed:access first`) | welcome credits, a recorded top-up, 2 commissions (one balance ends at -3000), 3 pending top-ups | their ledger entries and top-ups; their balances back to 0 | transfer references `SEED-TRF-...` |
| seedBookings | the patients of seedPatients and the providers of seedServiceAccess (else `Run npm run seed:patients and npm run seed:access first`) | 24 bookings over 40 days, with the commission entry of every completed or rated one | those bookings, their commission entries (the balances get the amounts back) | address `N Fake Street, Test City (seed data)` |

The only places that delete ledger entries are these seed resets: they use the native collection, filtered by their
own fake ids, under a loud comment (the model blocks every delete).
