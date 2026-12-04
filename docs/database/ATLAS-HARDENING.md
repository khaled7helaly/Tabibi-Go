# Atlas hardening: let the database enforce who writes what

Goal: the ownership table of `docs/database/SCHEMA.md` section 1 is enforced by MongoDB itself, not only by the code.
This document says what to click in Atlas; nothing here has been run.

## 1. Two database users with custom roles

Atlas > Database Access > Custom Roles: create `tabibi_admin_api_role` and `tabibi_client_api_role` with the actions
below ON THE DATABASE OF THE APP ONLY (for example `tabibi`), collection by collection. Then create two users:
`tabibi_admin_api` (role `tabibi_admin_api_role`) and `tabibi_client_api` (role `tabibi_client_api_role`), each with
its own long random password, and use each in its own API's `MONGO_URI`.

The Admin API column is taken from the code (every model call in `apps/admin/api/src/services`, `middlewares`,
`controllers` and `scripts`: `find / findOne / findById / exists / distinct / countDocuments / aggregate` = find;
`create` = insert; `updateOne / updateMany / findOneAndUpdate / findByIdAndUpdate / save` = update;
`deleteOne / deleteMany` = remove; an upsert needs insert and update). The Client API column is taken from the
ownership table, because that code is not written yet.

| Collection | Admin API user | Client API user |
|---|---|---|
| staffs | find, insert, update | none |
| sessions | find, insert, update | none |
| mfacredentials | find, insert, update, remove | none |
| auditlogs | find, insert | none |
| users | find | find, insert, update |
| patientprofiles | find, update | find, insert, update |
| patientverifications | find, update | find, insert |
| providerprofiles | find, update | find, insert, update |
| providerapplications | find, update | find, insert, update |
| providerdocuments | find, update | find, insert |
| interviews | find, insert, update | find |
| practicalexams | find, insert, update | find |
| professions | find, insert, update | find |
| servicecatalogs | find, insert, update | find |
| providerserviceaccesses | find, update | find, insert, update |
| services | find, insert, update | find, update |
| bookings | find | find, insert, update |
| notifications | insert | find, insert, update |
| ledgerentries | find, insert | find, insert |
| banktopups | find, insert, update | find, insert |
| platformsettings | find, insert, update | find |
| servicerequests, offers, ratings, otpcodes, refreshtokens | none | find, insert, update, remove (as its own code needs) |

Rules this table must keep (check them when you change it):
- `ledgerentries` is find and insert ONLY for both users: the database refuses every update and delete, so the
  append-only rule is enforced twice (the models block them too).
- `auditlogs` is find and insert only for the Admin user and nothing for the Client user.
- `staffs`, `sessions`, `mfacredentials` belong to the Admin user only.
- `users` and `bookings` are read only for the Admin user.
- `platformsettings`, `professions` and `servicecatalogs` are read only for the Client user.
- The fake-data seed resets delete fake ledger entries and bookings: run seeds with a separate development user (or the
  owner user on a development database), never with the app users.

## 2. Indexes

Mongoose creates the indexes of every model at start-up; that needs the `createIndex` action. Two options:
- (a) give `createIndex` on the collections each API declares, in each custom role; or
- (b) set `autoIndex: false` in production and create the indexes once with a privileged user.

Recommended: (b). The Admin API has `npm run db:indexes` (`src/scripts/dbIndexes.js`): run it once with a privileged
user after every deploy that changes an index (`-- --check` first to see what is missing; it never drops an index),
set `autoIndex: false` for production, and keep `createIndex` out of the app roles. Until `autoIndex` is off, use (a).

## 3. Good habits

- Keep Network Access restricted to the Render outbound addresses (no `0.0.0.0/0` outside testing).
- Separate, long random passwords per user; never reuse the Atlas owner login in an app.
- Rotate a password by creating the NEW user (same role) first, deploying with it, then deleting the old user.
- Test a role from Compass: connect as `tabibi_client_api` and try a forbidden action (for example delete a document
  from `ledgerentries` or read `staffs`): it must answer "not authorized".

## 4. If a role is too narrow

Symptom: a route answers 500 and the server log shows `not authorized on tabibi to execute command { update: ... }`
(or `insert`, `find`). Fix: add the missing action for that collection to the table above and to the role. Never
switch to a wider built-in role (`readWrite`, `dbAdmin`) to make the error go away.
