# Tabibi Go

Tabibi Go is a home-visit healthcare platform. The repository contains **two completely independent
backend servers** that share **one MongoDB Atlas database**:

| Server | Location | Entry point | Port | Audience |
|---|---|---|---|---|
| **Client API** (patient / provider) | `apps/client/api` | `src/app.js` | **5000** | mobile / patient app, provider app |
| **Admin API** (dashboard backend) | `apps/admin/api` | `src/server.js` | **5001** | staff dashboard (`apps/admin/web`) |

> **This is NOT a server merger.** The two Express applications keep their own entry point, routes,
> controllers, middleware, authentication, `package.json` and environment file. They never call each
> other over HTTP. **MongoDB is where they meet**: both read and write the *same* database
> (`tabibi_go`), and [`docs/database/SCHEMA.md`](docs/database/SCHEMA.md) is the contract that keeps
> the shared collections compatible.

---

## 1. Architecture

```
                       ┌─────────────────────────────────────────┐
                       │        MongoDB Atlas (one cluster)      │
                       │        database:  tabibi_go             │
                       │  users · providerprofiles · bookings …  │
                       └───────────────▲───────────────▲─────────┘
                                       │               │
                     reads/writes      │               │   reads/writes
                     shared data       │               │   shared data
                       ┌───────────────┴──┐         ┌──┴───────────────┐
                       │  Client API      │         │  Admin API       │
                       │  Express  :5000  │         │  Express  :5001  │
                       │  own auth (JWT   │         │  own auth (JWT   │
                       │  + refresh, OTP) │         │  + TOTP MFA)     │
                       └────────▲─────────┘         └────────▲─────────┘
                                │                            │
                        patient/provider app        staff dashboard (admin/web)
```

* **Two processes, two ports.** Started independently (or side by side with the helper scripts).
* **One database.** A patient created through the Client API is visible to the Admin API immediately,
  because it is the *same* `users` document. An admin decision (e.g. approving a provider) is visible
  to the Client API for the same reason. There is no replication, no sync job, no `/internal` API.
* **Independent authentication.** The Client API signs in patients/providers (email + password, OTP,
  Google). The Admin API signs in staff (email + password, TOTP two-factor). They share no secret and
  no session store.
* **Money.** Balances, ledger entries and top-ups are stored as **integer piastres** (1 EGP = 100
  piastres) in the shared collections. Prices are EGP with 2 decimals. The Client API converts only at
  its own boundary (see `apps/client/api/src/services/balance.service.js`).

The full collection-by-collection contract is in **[DATABASE_ARCHITECTURE.md](DATABASE_ARCHITECTURE.md)**;
the authoritative field/index/enum spec is [`docs/database/SCHEMA.md`](docs/database/SCHEMA.md).

---

## 2. Repository layout

```
Tabibi-Go/
├─ README.md                     ← this file
├─ DATABASE_ARCHITECTURE.md      ← collections, ownership, relationships
├─ DATABASE_MIGRATION_REPORT.md  ← migration findings & status
├─ docs/
│  ├─ database/
│  │  ├─ SCHEMA.md               ← the shared-DB contract (source of truth)
│  │  ├─ ATLAS-HARDENING.md
│  │  ├─ CLIENT-API-OBLIGATIONS.md
│  │  └─ DRIFT-REPORT-FINAL.md
│  └─ api/ADMIN-API.md
├─ apps/
│  ├─ client/
│  │  └─ api/                    ← CLIENT BACKEND (Express, port 5000)
│  │     ├─ src/app.js           ← entry point
│  │     ├─ src/config/database.js
│  │     ├─ src/models/  routes/  controllers/  services/  middleware/
│  │     ├─ .env.example
│  │     └─ package.json
│  └─ admin/
│     ├─ api/                    ← ADMIN BACKEND (Express, port 5001)
│     │  ├─ src/server.js        ← entry point
│     │  ├─ src/config/  models/  routes/  controllers/  services/  middlewares/
│     │  ├─ config.env.example
│     │  └─ package.json
│     └─ web/                    ← admin dashboard frontend (Vite + React)
└─ scripts/
   ├─ start-client.ps1           ← run Client API (5000) in its own window
   ├─ start-admin.ps1            ← run Admin API (5001) in its own window
   ├─ start-both.ps1             ← open both windows (two independent processes)
   └─ db/
      ├─ inspect-databases.js    ← READ-ONLY database/collection audit
      └─ migrate-to-tabibi-go.js ← safe, idempotent migration (dry-run by default)
```

---

## 3. Shared MongoDB Atlas configuration

* Cluster: `tabibi-go-cluster.msyxpdo.mongodb.net`
* Database (both servers): **`tabibi_go`**
* Both backends point at the *same* connection string:

  ```
  MONGO_URI=mongodb+srv://<username>:<password>@tabibi-go-cluster.msyxpdo.mongodb.net/tabibi_go?retryWrites=true&w=majority
  ```

* The Admin API derives the database name from the URI (`.../tabibi_go`).
* The Client API derives it from the URI too, and additionally accepts `MONGO_DB_NAME` (default
  `tabibi_go`) so the name is explicit in code (`apps/client/api/src/config/database.js`).
* **Credentials are never committed.** Each server has its own ignored environment file
  (`apps/client/api/.env`, `apps/admin/api/config.env`). Templates ship as `*.example`.
* Atlas **Network Access** must allow the machine's public IP (or `0.0.0.0/0` for local development).

> Note: `docs/database/SCHEMA.md` §1 still says "Client 4000 / Admin 3000" — that is a historical
> note. The development ports mandated for this integration are **Client 5000** and **Admin 5001**
> (configured in each server's env file).

---

## 4. Environment variables

### Client API — `apps/client/api/.env` (template: `.env.example`)

| Variable | Purpose |
|---|---|
| `PORT` | HTTP port (**5000**) |
| `NODE_ENV` | `development` / `production` |
| `MONGO_URI` | Shared Atlas URI (database `tabibi_go`) |
| `MONGO_DB_NAME` | Optional explicit DB name (default `tabibi_go`) |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `JWT_PENDING_SECRET` | Token signing keys |
| `JWT_ACCESS_EXPIRY`, `JWT_REFRESH_EXPIRY` | Token lifetimes |
| `GOOGLE_CLIENT_ID` | Google sign-in audience (optional) |
| `OTP_SECRET` | HMAC key for OTP codes |
| `SMTP_EMAIL`, `SMTP_APP_PASSWORD` | Nodemailer delivery for OTP emails |
| `STORAGE_PROVIDER` | `local` (files under `storage/documents`) |

### Admin API — `apps/admin/api/config.env` (template: `config.env.example`)

| Variable | Purpose |
|---|---|
| `PORT` | HTTP port (**5001**) |
| `NODE_ENV` | `development` / `production` |
| `MONGO_URI` | Shared Atlas URI (database `tabibi_go`) |
| `JWT_SECRET` | Access-token signing key |
| `MFA_ENCRYPTION_KEY` | AES-256-GCM key for TOTP secrets (32 random bytes, base64) |
| `CORS_ORIGINS` | Comma-separated allowed frontend origins (e.g. `http://localhost:5173`) |
| `TRUST_PROXY`, `RATE_LIMIT_GLOBAL_MAX`, `MONGO_AUTO_INDEX` | Optional tuning |
| `OWNER_NAME`, `OWNER_EMAIL` | Used once by `npm run seed` to create the owner account |

---

## 5. Installation

Each backend is installed independently (no npm workspaces).

```powershell
# Client API
cd d:\Khaled-Projects\tabibi-go\apps\client\api
Copy-Item .env.example .env     # then edit .env and set MONGO_URI + secrets
npm install

# Admin API
cd d:\Khaled-Projects\tabibi-go\apps\admin\api
Copy-Item config.env.example config.env   # then edit config.env and set MONGO_URI + secrets
npm install
```

Database helper scripts (used for the audit/migration):

```powershell
cd d:\Khaled-Projects\tabibi-go\scripts\db
npm install
```

---

## 6. Running the servers

### Client API (port 5000)

```powershell
cd d:\Khaled-Projects\tabibi-go\apps\client\api
npm start          # node src/app.js
# or, with auto-reload:
npm run dev        # nodemon src/app.js
```

### Admin API (port 5001)

```powershell
cd d:\Khaled-Projects\tabibi-go\apps\admin\api
npm start          # node src/server.js  (reads PORT from config.env)
# or, with auto-reload:
npm run dev        # nodemon src/server.js
```

### Both at once (still two independent processes)

```powershell
# from the repository root
powershell -ExecutionPolicy Bypass -File .\scripts\start-both.ps1
```

`start-both.ps1` opens **two** PowerShell windows and runs `start-client.ps1` and `start-admin.ps1`
in them. It does not merge or supervise the applications — closing a window stops only that server.
You can also run the two scripts directly:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\start-client.ps1
powershell -ExecutionPolicy Bypass -File .\scripts\start-admin.ps1
```

Health checks:

```
GET http://localhost:5000/            → { "message": "TabibiGo Backend is Running!" }
GET http://localhost:5001/api/health  → Admin API health payload
```

---

## 7. Testing

```powershell
# Client API — in-process integration/security suite (needs a reachable MONGO_URI)
cd d:\Khaled-Projects\tabibi-go\apps\client\api
npm test                               # node test_suite.js
node test_admin_client_e2e.js          # admin↔client end-to-end checks
```

```powershell
# Admin API — QA helpers (need a running Admin API + database)
cd d:\Khaled-Projects\tabibi-go\apps\admin\api
node qa-admin.js create                # create a throwaway admin for E2E sign-in
node qa-admin.js delete                # remove it afterwards
npm run db:indexes                     # (re)build the shared indexes
```

> Both suites need real Atlas credentials. Until those are configured, the only checks that can run
> locally are the module-load checks below.
>
> ```powershell
> cd d:\Khaled-Projects\tabibi-go\apps\client\api
> node -e "require('./src/app'); console.log('CLIENT_APP_LOAD_OK')"
>
> cd d:\Khaled-Projects\tabibi-go\apps\admin\api
> $env:CORS_ORIGINS="http://localhost:5173"; node -e "require('./src/app'); console.log('ADMIN_APP_LOAD_OK')"
> ```

The 15-point verification checklist and its current results are recorded in
[DATABASE_MIGRATION_REPORT.md](DATABASE_MIGRATION_REPORT.md).

---

## 8. Database migration

The Client backend historically used a database named `TabibiGo-Users`; the goal is a single shared
database `tabibi_go`. The safe procedure (backup → inspect → dry-run → apply) is documented in
[DATABASE_MIGRATION_REPORT.md](DATABASE_MIGRATION_REPORT.md). The tooling lives in `scripts/db`:

```powershell
cd d:\Khaled-Projects\tabibi-go\scripts\db

# 1. READ-ONLY audit (lists databases, collections, counts, indexes, duplicate keys)
node inspect-databases.js --uri "mongodb+srv://<user>:<pass>@tabibi-go-cluster.msyxpdo.mongodb.net/?retryWrites=true&w=majority"

# 2. Dry run: show what WOULD be migrated, write nothing
node migrate-to-tabibi-go.js --source "mongodb+srv://<user>:<pass>@…/TabibiGo-Users"

# 3. Apply (idempotent, preserves ObjectIds, upserts by _id, backs up first)
node migrate-to-tabibi-go.js --source "mongodb+srv://<user>:<pass>@…/TabibiGo-Users" --backup .\backup --apply
```

> The migration never drops/deletes/clears anything and never writes without `--apply`. If any step
> could lose data, stop and review the plan first — see the migration report.

---

## 9. GitHub branch & publishing

* Repository: `https://github.com/khaled7helaly/Tabibi-Go`
* Integration branch: **`feat/shared-mongodb-atlas`**
* The branch adds `apps/client/api` and shared-DB configuration **without touching** the Admin API,
  the admin web app, or their existing behaviour.
* No force pushes; the default branch is never rewritten.
* Committed: source code, `package-lock.json`, docs, migration scripts.
  Excluded: `node_modules/`, `config.env`/`.env*`, `storage/`, `uploads/`, build output.

---

## 10. Documentation index

| Document | Contents |
|---|---|
| [`docs/database/SCHEMA.md`](docs/database/SCHEMA.md) | Authoritative field/type/enum/index contract for the shared DB |
| [DATABASE_ARCHITECTURE.md](DATABASE_ARCHITECTURE.md) | Every collection, its owner, shared vs. private, relationships |
| [DATABASE_MIGRATION_REPORT.md](DATABASE_MIGRATION_REPORT.md) | Migration findings, operations, remaining actions, verification |
| [`docs/database/ATLAS-HARDENING.md`](docs/database/ATLAS-HARDENING.md) | Atlas roles, index management |
| [`docs/api/ADMIN-API.md`](docs/api/ADMIN-API.md) | Admin API endpoint reference |
