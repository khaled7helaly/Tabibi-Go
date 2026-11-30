# Frontend Upgrade Log

Branch: `chore/world-class-frontend`
Target: world-class, production-ready, bilingual (AR + EN) Next.js frontend
Started: 2026-11-30

---

## Step 0 — Setup & Detection (2026-11-30)

### Branch
Created `chore/world-class-frontend` from `chore/perf-seo-a11y`.
Untracked files from parent branch preserved and committed alongside:
- `src/app/(auth)/error.tsx`, `loading.tsx`
- `src/app/(patient)/error.tsx`, `loading.tsx`
- `src/app/(provider)/error.tsx`, `loading.tsx`
- `src/app/(public)/error.tsx`, `loading.tsx`
- `src/app/global-error.tsx`
- `src/app/not-found.tsx`

### Stack Detection

| Area | Current State |
|---|---|
| Framework | Next.js 16.4.6 (App Router) |
| React | 19.3.1 (Server Components by default) |
| TypeScript | 5.9.3 strict, noEmit, bundler moduleResolution |
| Styling | Tailwind CSS v4.3.5 (`@import "tailwindcss"`, `@theme inline`) |
| Package manager | npm (package-lock.json present) |
| Font | Plus Jakarta Sans (latin) + JetBrains Mono (latin) via `next/font/google` |
| Icons | lucide-react 1.84.0 |
| Validation | Zod 4.6.7 |
| Utility | clsx 2.1.1, tailwind-merge 3.3.1 |
| State | Custom React Context (AuthProvider, ToastProvider) |
| i18n | **None** — English-only, hardcoded strings throughout |
| Tests | **None** — no test framework installed |
| State lib | **None** — no Redux or Zustand |
| Backend | Separate Node.js API at `localhost:5000/api` (outside this workspace) |
| Hosting | (not configured) |
| CI | **None** |

### Route Groups

| Group | Routes |
|---|---|
| `(public)` | `/`, `/services`, `/services/[id]`, `/providers/[id]` |
| `(auth)` | `/login`, `/register`, `/forgot-password`, `/verify-otp`, `/reset-password` |
| `(patient)` | `/dashboard`, `/requests/**`, `/bookings/**`, `/chat/[id]`, `/notifications`, `/profile` |
| `(provider)` | `/provider/dashboard`, `/provider/services/**`, `/provider/applications/**`, `/provider/bookings/**`, `/provider/profile/**`, `/provider/notifications` |

### Known Issues (pre-upgrade)

| # | Issue | File | Priority |
|---|---|---|---|
| 1 | `lang="en"` hardcoded in root layout | `src/app/layout.tsx:33` | High |
| 2 | `<img>` raw tag instead of `next/image` | `src/app/(public)/page.tsx:84` | High |
| 3 | `export const dynamic = "force-dynamic"` on home page | `src/app/(public)/page.tsx:18` | Medium |
| 4 | No security headers (CSP, HSTS, etc.) | `next.config.ts` | High |
| 5 | No sitemap or robots.txt | — | Medium |
| 6 | No i18n library — zero Arabic support | — | High |
| 7 | No test framework | — | Medium |
| 8 | No error monitoring integration | `src/app/global-error.tsx:7` | Medium |
| 9 | Fonts load latin subset only (no Arabic) | `src/app/layout.tsx:8-16` | High |
| 10 | No WCAG AA audit baseline | — | High |

### File Tree Summary

```
src/
  config/     env.ts, navigation.ts, site.ts
  constants/  locations.ts, statuses.ts
  lib/        utils/cn.ts, utils/errors.ts, validations/common.ts
              auth/session.ts, api/endpoints.ts, api/client.ts
  providers/  ToastProvider.tsx, AuthProvider.tsx
  hooks/      useAuth.ts, useToast.ts, useDebounce.ts, usePagination.ts
  components/
    ui/       Button, Input, Textarea, Select, Card, Badge, Alert,
              Spinner, EmptyState, Modal, Tabs, Avatar, Skeleton
    forms/    FormField, PasswordInput, OtpInput, ContactForm
    shared/   StatusBadge, Pagination, RatingStars, ConfirmDialog,
              PageHeader, AddressFields, RoleGuard
    layouts/  PublicNavbar, PublicFooter, AuthShell, PatientShell, ProviderShell
  features/
    auth/       types, schemas, services, hooks, components (5 forms)
    services/   services.service.ts, ServiceCard, ServiceDiscoveryView
    providers/  publicProviders.service.ts, PublicProviderView
    patient/    requests, bookings, chat, notifications, profile sub-features
  types/      index.ts (shared types)
  app/        163 files total (layout, routes, globals.css)
```

---

## Baseline Audit Results (Step 1)

> To be filled after Step 1 runs.

---

## Steps Index

| Step | Title | Status |
|---|---|---|
| 0 | Setup & Detection | ✅ Done |
| 1 | Baseline Audit | ⏳ Next |
| 2 | Dependencies & Security Hygiene | — |
| 3 | Architecture & Folder Structure | — |
| 4 | Styles Architecture & Design System | — |
| 5 | i18n Foundation | — |
| 6 | Translate + RTL/LTR | — |
| 7 | Rendering, Data & API Layer | — |
| 8 | State Management | — |
| 9 | Performance | — |
| 10 | SEO | — |
| 11 | Accessibility | — |
| 12 | Security, Privacy & Web Standards | — |
| 13 | Tests, CI & Docs | — |
| 14 | Final Verification & Report | — |

---

## Backend Change Requests

> Backend issues requiring API changes go here with endpoint, request/response example, and expected behavior.

---

## Decisions Log

| Date | Step | Decision | Rationale |
|---|---|---|---|
| 2026-11-30 | 0 | Branched from `chore/perf-seo-a11y` not `main` | Parent branch held untracked error/loading boundaries worth preserving |
| 2026-11-30 | 0 | Kept untracked error/loading files as-is | Well-structured, no changes needed before committing |
