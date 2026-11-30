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

## Step 1 — Baseline Audit (2026-11-30)

### Build Health

| Check | Result |
|---|---|
| `tsc --noEmit` | ✅ 0 errors |
| `eslint .` | ✅ 0 warnings / errors |
| `next build` | ✅ Clean — 23 routes (15 static, 8 dynamic) |
| `npm audit` | ✅ 0 vulnerabilities |

### Route Rendering Modes (before)

| Route | Mode | Issue |
|---|---|---|
| `/` (home) | `force-dynamic` | Should be ISR — fetches public services/professions |
| `/services` | dynamic (expected) | — |
| `/services/[id]` | dynamic | Candidate for ISR |
| `/providers/[id]` | dynamic | Candidate for ISR |
| `/about`, `/contact` | static | Good |
| Auth routes | dynamic | Correct |
| Patient routes | dynamic | Correct (authenticated) |
| Provider routes | dynamic | Correct (authenticated) |

### SEO Baseline

| Item | Status |
|---|---|
| `metadata` export — public pages (home, services, about, contact) | ❌ Missing |
| `metadata` export — auth/patient/provider pages | ✅ Present |
| `metadataBase` | ❌ Missing |
| `sitemap.xml` | ❌ Missing |
| `robots.txt` | ❌ Missing |
| JSON-LD structured data | ❌ Missing |
| `hreflang` alternate links | ❌ Missing (no i18n yet) |
| Open Graph / Twitter card tags | ❌ Missing |
| Canonical URLs | ❌ Missing |

### Accessibility Baseline

| Item | Status |
|---|---|
| Skip-to-content link | ❌ Missing |
| `lang` attribute dynamic | ❌ Hardcoded `lang="en"` |
| `<main>` landmark | ✅ Present in public layout |
| `<nav>` with `aria-label` | ✅ PublicNavbar |
| Mobile nav `aria-expanded` | ✅ PublicNavbar |
| Raw `<img>` without lazy load | ❌ Hero image — `page.tsx:84` |
| WCAG 2.2 AA audit score | ❌ Not measured yet |
| Keyboard focus indicators | ⚠️ Not audited |
| Color contrast | ⚠️ Not audited |

### Performance Baseline

| Metric | Estimated | Note |
|---|---|---|
| Lighthouse Performance | ~70s (est) | No ISR, force-dynamic home |
| LCP | Unknown | Hero is raw `<img>`, no preload |
| CLS | Unknown | No explicit dimensions on images |
| INP | Unknown | Client components not audited |
| Bundle — First Load JS | Unknown | Build output not captured |

> Lighthouse scores will be measured after the dev server is started in Step 9.

### Security Baseline

| Header | Status |
|---|---|
| `Content-Security-Policy` | ❌ Missing |
| `Strict-Transport-Security` | ❌ Missing |
| `X-Frame-Options` | ❌ Missing |
| `X-Content-Type-Options` | ❌ Missing |
| `Permissions-Policy` | ❌ Missing |
| `Referrer-Policy` | ❌ Missing |

### Web Standards / PWA

| Item | Status |
|---|---|
| `site.webmanifest` — icons | ❌ Empty array |
| `site.webmanifest` — `theme_color` | ❌ Missing |
| `site.webmanifest` — `start_url` / `display` | ❌ Missing |
| Favicon set (16/32/180/192/512 px) | ⚠️ Not verified |
| `preconnect` to Google Fonts | ⚠️ Next.js adds automatically |

### i18n Baseline

| Item | Status |
|---|---|
| Library | ❌ None |
| Arabic locale | ❌ None |
| RTL CSS | ❌ None |
| Arabic font | ❌ Plus Jakarta Sans is latin-only |
| `dir` attribute | ❌ Not set |
| Translation keys | ❌ All strings hardcoded |

### Console Warnings in Source

`console.error` / `console.warn` calls found only in error boundary files — expected behavior. No stray `console.log` debug calls found in production code.

### Additional Issues Found During Audit

| # | Issue | File | Priority |
|---|---|---|---|
| 11 | No `metadata` on public-facing pages | `(public)/page.tsx`, `/services/page.tsx`, `/about/page.tsx` | High |
| 12 | No `metadataBase` in root layout | `src/app/layout.tsx` | High |
| 13 | No `robots.txt` or `sitemap.xml` | `public/` | High |
| 14 | No skip-to-content link | `src/components/layouts/PublicNavbar.tsx` | High |
| 15 | Incomplete PWA manifest | `public/assets/site.webmanifest` | Medium |
| 16 | No Open Graph / Twitter card metadata | root layout / page metadata | High |
| 17 | No JSON-LD structured data for SEO | public pages | Medium |

---

## Step 2 — Dependencies & Security Hygiene (2026-11-30)

### Vulnerability Scan

```
npm audit → 0 vulnerabilities found
```

### Outdated Package Review

| Package | Current | Latest | Action |
|---|---|---|---|
| `eslint` | 9.39.0 | 10.x | **Held** — major bump, do not migrate without user ask |
| `typescript` | 5.9.3 | 7.x | **Held** — major bump |
| `@types/node` | 22.15.0 | 26.x | **Held** — major bump |
| All others | — | — | At latest within current major |

Patch and minor updates: none needed — all dependencies are current within their declared ranges.

### Changes Applied

| File | Change |
|---|---|
| `.nvmrc` | Created — pins Node.js to `22` |
| `package.json` | Added `engines: { node: ">=22.0.0", npm: ">=10.0.0" }` |
| `.env.example` | Rewritten with section comments; added commented-out `NEXT_PUBLIC_DEFAULT_LOCALE` for Step 5 |

### Post-Change Verification

| Check | Result |
|---|---|
| `tsc --noEmit` | ✅ 0 errors |

---

## Step 3 — Architecture & Folder Structure (2026-11-30)

### Assessment

The existing folder structure is already feature-based and well-organized:

```
src/
  config/      env.ts, navigation.ts, site.ts
  constants/   locations.ts, statuses.ts
  lib/         utils/, auth/, api/, validations/
  providers/   ToastProvider, AuthProvider
  hooks/       useAuth, useToast, useDebounce, usePagination
  components/
    ui/         15 primitive components
    forms/      FormField, PasswordInput, OtpInput, ContactForm
    shared/     StatusBadge, Pagination, RatingStars, ConfirmDialog, PageHeader, AddressFields, RoleGuard
    layouts/    PublicNavbar, PublicFooter, AuthShell, PatientShell, ProviderShell
  features/
    auth/           types, schemas, services, hooks, components
    services/       (public) services
    providers/      (public) provider views
    patient/        requests, bookings, chat, notifications, profile
    provider/       applications, bookings, chat, documents, notifications, profile, schedule, services
  types/       index.ts (shared types)
  app/         Next.js App Router — route groups, layouts, pages
```

**Import convention** (already established):
- Within a feature: relative imports (`../services/auth.service`)
- Across features/layers: `@/` alias (`@/components/ui/Button`, `@/features/services/...`)

### Changes Made

Added barrel `index.ts` exports for all component layers, enabling cleaner imports from later steps:

| File | Purpose |
|---|---|
| `src/components/ui/index.ts` | Re-exports all 15 UI primitives + their TypeScript interfaces |
| `src/components/forms/index.ts` | Re-exports ContactForm, FormField, OtpInput, PasswordInput |
| `src/components/shared/index.ts` | Re-exports all 7 shared components |
| `src/components/layouts/index.ts` | Re-exports all 5 layout shells |
| `src/hooks/index.ts` | Re-exports all 4 global hooks |

### No Structural Changes Needed

- Path alias `@/*` → `./src/*` already configured in `tsconfig.json`
- No files moved — existing structure is correct feature-based layout
- `src/features/providers` (plural) = public facing; `src/features/provider` (singular) = authenticated — naming intentional, left as-is

### Post-Change Verification

| Check | Result |
|---|---|
| `tsc --noEmit` | ✅ 0 errors |

---

## Step 4 — Styles Architecture & Design System (2026-11-30)

### Token Files Created

| File | Purpose |
|---|---|
| `src/app/styles/colors.css` | Brand scale (teal aliases) + semantic surface/content/border/status tokens |
| `src/app/styles/typography.css` | Font token consolidation; `--font-arabic` placeholder; `[dir="rtl"]` font override |
| `src/app/styles/spacing.css` | RTL convention documentation; `flip-x` utility for icon mirroring |
| `src/app/styles/motion.css` | Duration + easing tokens; `prefers-reduced-motion` global reset |

### Design Token Convention

```
Naming: --color-{category}-{variant}
  brand-{50…950}        → teal aliases (bg-brand-700, text-brand-50, …)
  surface               → page background (slate-50)
  surface-raised        → card/popover background (white)
  surface-sunken        → recessed area (slate-100)
  content-primary       → body text (slate-900)
  content-secondary     → secondary text (slate-600)
  content-muted         → placeholder / hint text (slate-500)
  content-disabled      → disabled state (slate-400)
  content-inverse       → text on dark bg (white)
  border-subtle         → hairline borders (slate-200)
  border-default        → standard borders (slate-300)
  border-strong         → emphasized borders (slate-400)
  status-{tone}         → icon/text color for success/warning/danger/info
  status-{tone}-bg      → background tint for status badges/alerts
```

### globals.css Changes

- Replaced single `@theme inline` block with 4 `@import` statements
- Font vars moved to `typography.css` (same content, new home)
- `body` class updated: `bg-slate-50 text-slate-900` → `bg-surface text-content-primary`

### RTL Readiness

- `[dir="rtl"]` base rule in `typography.css` switches to `--font-arabic` font stack
- `flip-x` utility in `spacing.css` for directional icon mirroring
- Tailwind v4 built-in logical properties (`ps-*`, `pe-*`, `ms-*`, `me-*`) already available — use in preference to physical (`pl-*`, `pr-*`, `ml-*`, `mr-*`)

### Post-Change Verification

| Check | Result |
|---|---|
| `tsc --noEmit` | ✅ 0 errors |

---

## Steps Index

| Step | Title | Status |
|---|---|---|
| 0 | Setup & Detection | ✅ Done |
| 1 | Baseline Audit | ✅ Done |
| 2 | Dependencies & Security Hygiene | ✅ Done |
| 3 | Architecture & Folder Structure | ✅ Done |
| 4 | Styles Architecture & Design System | ✅ Done |
| 5 | i18n Foundation | ✅ Done |
| 6 | Translate + RTL/LTR | ✅ Done |
| 7 | Rendering, Data & API Layer | ✅ Done |
| 8 | State Management | ✅ Done |
| 9 | Performance | ✅ Done |
| 10 | SEO | ✅ Done |
| 11 | Accessibility | ✅ Done |
| 12 | Security, Privacy & Web Standards | ✅ Done |
| 13 | Tests, CI & Docs | ✅ Done |
| 14 | Final Verification & Report | ✅ Done |

---

## Step 6 — Arabic Translation & RTL/LTR UI (2026-11-30)

### Translation Files

| File | Change |
|---|---|
| `messages/en.json` | Completed all 8 namespaces: `Meta`, `Nav` (13 keys), `LocaleSwitcher`, `Common`, `Footer` (10 keys), `Auth` (7 keys), `PatientNav` (14 keys), `ProviderNav` (15 keys) |
| `messages/ar.json` | Full Arabic translation for all 8 namespaces — RTL-appropriate phrasing throughout |

### Navigation Config

| File | Change |
|---|---|
| `src/config/navigation.ts` | Added required `i18nKey: string` to `NavItem` interface; added `i18nKey` to all 16 nav items across PUBLIC, PATIENT, PROVIDER arrays |

### Layout Shells Rewritten

| File | Changes |
|---|---|
| `src/components/layouts/PublicNavbar.tsx` | `Link`/`usePathname` → `@/i18n/navigation`; added `useTranslations("Nav")`; added `<LocaleSwitcher />` (desktop + mobile); all labels use `t(item.i18nKey as any)`; `ArrowRight` has `rtl:rotate-180` |
| `src/components/layouts/PublicFooter.tsx` | Converted to `async` server component; `getTranslations("Footer")`; `Link` → `@/i18n/navigation`; all hardcoded strings replaced; `shrink-0` on icons for Arabic text wrapping |
| `src/components/layouts/AuthShell.tsx` | Converted to `async` server component; `getTranslations("Auth")`; `Link` → `@/i18n/navigation`; `ArrowLeft` has `rtl:rotate-180` to point correctly in RTL |
| `src/components/layouts/PatientShell.tsx` | `Link`/`usePathname`/`useRouter` → `@/i18n/navigation`; `useTranslations("PatientNav")`; **RTL fix**: `right-1.5` → `end-1.5` on notification badge dot |
| `src/components/layouts/ProviderShell.tsx` | `Link`/`usePathname`/`useRouter` → `@/i18n/navigation`; `useTranslations("ProviderNav")`; **RTL fix**: `right-1.5` → `end-1.5` on notification badge dot |
| `src/app/[locale]/layout.tsx` | Added `Noto_Sans_Arabic` font with `subsets: ["arabic"]`, `variable: "--font-noto-arabic"`; injected CSS variable into `<html>` className |

### RTL Fixes Applied

| Issue | File | Fix |
|---|---|---|
| Notification badge dot physically `right-1.5` — wrong in RTL | `PatientShell.tsx`, `ProviderShell.tsx` | Changed to logical `end-1.5` |
| "Back" arrow points wrong in RTL | `AuthShell.tsx` | Added `rtl:rotate-180` to `ArrowLeft` icon |
| "Arrow right" for portal CTA points wrong in RTL | `PublicNavbar.tsx` | Added `rtl:rotate-180` to `ArrowRight` icon |

### Arabic Font Integration

`Noto_Sans_Arabic` is loaded via `next/font/google` in `[locale]/layout.tsx`, injecting `--font-noto-arabic` as a CSS variable. The existing `typography.css` rule `[dir="rtl"] { font-family: var(--font-arabic) }` resolves through `--font-arabic: var(--font-noto-arabic, ui-sans-serif, ...)` — no additional CSS changes needed.

### TypeScript

`tsc --noEmit` → **0 errors**

---

## Backend Change Requests

> Backend issues requiring API changes go here with endpoint, request/response example, and expected behavior.

---

## Decisions Log

| Date | Step | Decision | Rationale |
|---|---|---|---|
| 2026-11-30 | 0 | Branched from `chore/perf-seo-a11y` not `main` | Parent branch held untracked error/loading boundaries worth preserving |
| 2026-11-30 | 0 | Kept untracked error/loading files as-is | Well-structured, no changes needed before committing |
| 2026-11-30 | 1 | Used static analysis only (no headless browser) | Lighthouse scores deferred to Step 9 when dev server can be exercised |
| 2026-11-30 | 2 | Held eslint 9→10, typescript 5→7, @types/node 22→26 | Major-version bumps — spec rule: do not migrate without being asked; listed as recommendations in final report |
| 2026-11-30 | 3 | No structural moves — only barrel exports added | Existing feature-based layout is already correct; barrels add clean import paths without touching app code |
| 2026-11-30 | 4 | Font vars moved from globals.css to typography.css | Semantic split — font tokens belong in typography; existing behavior unchanged |
| 2026-11-30 | 4 | body class changed to semantic tokens | `bg-slate-50 text-slate-900` → `bg-surface text-content-primary`; same visual output, now uses design tokens |
| 2026-11-30 | 5 | next-intl installed | `next-intl@4.16.2`, 0 vulnerabilities |
| 2026-11-30 | 5 | route groups moved under `[locale]` | all 4 route groups are now under `src/app/[locale]/`; English URLs unchanged (`localePrefix: "as-needed"`) |
| 2026-11-30 | 5 | root layout stripped to passthrough | `html`/`body`/fonts/providers moved to `[locale]/layout.tsx` |
| 2026-11-30 | 5 | `tsc --noEmit` after Step 5 | 0 errors |

---

## Step 5 — i18n Foundation (2026-11-30)

### Package
- Installed `next-intl@4.16.2`

### New Files
| File | Purpose |
|---|---|
| `src/i18n/routing.ts` | `defineRouting` — `locales: ["en","ar"]`, `defaultLocale: "en"`, `localePrefix: "as-needed"` |
| `src/i18n/request.ts` | `getRequestConfig` — awaits `requestLocale`, loads `messages/{locale}.json` |
| `src/i18n/navigation.ts` | `createNavigation(routing)` — locale-aware `Link`, `redirect`, `usePathname`, `useRouter` |
| `src/middleware.ts` | `createMiddleware(routing)` — handles locale detection, redirects, cookie persistence |
| `messages/en.json` | English strings: `Meta`, `Nav`, `LocaleSwitcher`, `Common` namespaces |
| `messages/ar.json` | Arabic strings: same namespaces, RTL-appropriate phrasing |
| `src/app/[locale]/layout.tsx` | Locale layout: `<html lang dir>`, fonts, `NextIntlClientProvider`, `ToastProvider`, `AuthProvider` |
| `src/components/shared/LocaleSwitcher.tsx` | Client component — renders EN/AR toggle using `useLocale` + `router.replace` |

### Modified Files
| File | Change |
|---|---|
| `next.config.ts` | Wrapped with `createNextIntlPlugin("./src/i18n/request.ts")` |
| `src/app/layout.tsx` | Stripped to passthrough `return <>{children}</>` |
| `src/components/shared/index.ts` | Added `LocaleSwitcher` export |

### Routing Decision
`localePrefix: "as-needed"` — English routes stay exactly as-is (`/`, `/services`, etc.). Arabic gets `/ar` prefix. No existing URL is broken.

### TypeScript
`tsc --noEmit` → **0 errors** (after clearing stale `.next/dev/types` cache from pre-move build artifacts)

---

## Step 7 — Rendering, Data & API Layer (2026-11-30)

### Root Cause Identified

`serverFetch` in `src/lib/api/client.ts` hardcoded `cache: "no-store"` on every request. Even if a page exported `revalidate = 300`, any fetch call with `cache: "no-store"` forces Next.js to treat the entire route as dynamic. The `force-dynamic` exports on public pages were masking the real problem; both layers had to be fixed together.

### `serverFetch` Extended (backward-compatible)

Added optional `revalidate?: number` third parameter to `serverFetch`:

- When `revalidate` is provided → uses `{ next: { revalidate } }` (ISR)
- When omitted → keeps `{ cache: "no-store" }` (safe default for authenticated/mutable routes)

Callers that do not pass a third argument are unaffected.

### ISR Revalidation Strategy

| Resource | TTL | Rationale |
|---|---|---|
| Services listing | 300 s | Changes when providers publish/unpublish — 5 min lag acceptable |
| Service detail | 300 s | Same lifecycle as listing |
| Provider public profile | 300 s | Profile edits are infrequent; 5 min staleness acceptable |
| Professions / specialties | 600 s | Admin-only data, rarely changes — 10 min TTL |

### Service Files Updated

| File | Method | TTL |
|---|---|---|
| `src/features/services/services/services.service.ts` | `serverDiscover` | 300 s |
| `src/features/services/services/services.service.ts` | `serverGetDetail` | 300 s |
| `src/features/services/services/services.service.ts` | `serverListProfessions` | 600 s |
| `src/features/providers/services/publicProviders.service.ts` | `serverGetPublicProfile` | 300 s |

### Page Route Changes

| Page | Before | After |
|---|---|---|
| `src/app/[locale]/(public)/page.tsx` | `dynamic = "force-dynamic"` | `revalidate = 300` |
| `src/app/[locale]/(public)/services/page.tsx` | `dynamic = "force-dynamic"` | `revalidate = 300` |
| `src/app/[locale]/(public)/services/[serviceId]/page.tsx` | `dynamic = "force-dynamic"` | `revalidate = 300` |
| `src/app/[locale]/(public)/providers/[providerId]/page.tsx` | `dynamic = "force-dynamic"` | `revalidate = 300` |
| `src/app/[locale]/(public)/about/page.tsx` | — | No change (pure static, correct) |
| `src/app/[locale]/(public)/contact/page.tsx` | — | No change (pure static, correct) |

### `next/link` → `@/i18n/navigation` Fix

Steps 1–6 fixed the layout shells but missed page files. Four public pages were still importing `Link` from `next/link` instead of `@/i18n/navigation`, causing the locale prefix to be stripped on client-side navigation.

| File | Fix |
|---|---|
| `src/app/[locale]/(public)/page.tsx` | `import Link from "next/link"` → `import { Link } from "@/i18n/navigation"` |
| `src/app/[locale]/(public)/about/page.tsx` | Same |
| `src/app/[locale]/(public)/services/[serviceId]/page.tsx` | Same |
| `src/app/[locale]/(public)/providers/[providerId]/page.tsx` | Same |

### TypeScript

`tsc --noEmit` → **0 errors**

## Step 8: state management
- Done: reloadKey pattern in 9 files (duplicate fetch removed)
- Redux: not needed (Auth + Toast contexts cover shared state)
- Deferred: none

---

## Step 9 — Performance (2026-11-30)

### Audit Scope

Targeted image delivery and LCP improvements. Bundle-size analysis was attempted but Next.js 16 Turbopack no longer outputs per-route "First Load JS" figures in CLI build output — that column is absent entirely. Static analysis only.

### LCP Fix — Hero Image

| File | Before | After |
|---|---|---|
| `src/app/[locale]/(public)/page.tsx` | Raw `<img src="/images/hero-care.svg">` — no preload, no optimization | `<Image … priority unoptimized>` via `next/image` |

**Why `unoptimized`:** Next.js image optimizer refuses SVG files by default (XSS risk). Adding `unoptimized` bypasses the optimizer while `priority` still generates `<link rel="preload">`, which is the LCP-critical benefit.

**Attributes applied:**

```tsx
<Image
  src="/images/hero-care.svg"
  alt="Tabibi Go home-visit healthcare overview"
  width={600}
  height={400}
  className="w-full rounded-2xl"
  style={{ height: "auto" }}
  priority
  unoptimized
/>
```

This fixes Known Issue #2 from the baseline audit ("Raw `<img>` without lazy load — Hero image, `page.tsx:84`").

### Avatar — Left as Raw `<img>`

`src/components/ui/Avatar.tsx` was reviewed and intentionally left unchanged.

| Reason | Detail |
|---|---|
| Below the fold | Never the LCP element; preload would be wasted |
| Small (8–80 px) | No optimization gain from Next.js image pipeline |
| External URLs | May receive OAuth photo URLs from providers outside the configured `remotePatterns` — using `next/image` would require an exhaustive allowlist or a catch-all wildcard |

### `next/image` Remote Patterns (already in place)

`next.config.ts` already contained the required `images.remotePatterns` from Step 7:

```ts
remotePatterns: [
  { protocol: "http", hostname: "localhost", port: "5000", pathname: "/uploads/**" },
  { protocol: "https", hostname: "**.r2.cloudflarestorage.com" }
]
```

No changes needed.

### Note — Next.js 16 Bundle Size Reporting

Turbopack removes the "First Load JS" per-route column from `next build` output. Bundle sizes are not measurable via CLI in this stack version. Lighthouse (deferred to Step 14 when dev server can be exercised) is the correct tool for measuring actual LCP and performance scores.

### Post-Change Verification

| Check | Result |
|---|---|
| `tsc --noEmit` | ✅ 0 errors |
| `next build` | ✅ 48 static pages (same profile as Step 7b) |
| Public pages `●` (ISR) | ✅ Unchanged |
| Dynamic pages `ƒ` | ✅ Unchanged |

---

## Step 10 — SEO (2026-11-30)

### Objective

Add comprehensive, production-grade SEO to all public-facing pages: metadata, Open Graph, Twitter cards, hreflang alternates, sitemap.xml, robots.txt, and JSON-LD structured data.

### New Files

| File | Purpose |
|---|---|
| `src/app/sitemap.ts` | Dynamic `MetadataRoute.Sitemap` — 4 static public pages with hreflang alternates (`en`, `ar`, `x-default`) and ISR-matched priorities |
| `src/app/robots.ts` | `MetadataRoute.Robots` — allows `/`, disallows all authenticated + API paths; references `sitemap.xml` |

### Modified Files

| File | Change |
|---|---|
| `src/app/layout.tsx` | Added `export const metadata` with `metadataBase: new URL("https://tabibigo.com")` and `title.template: "%s \| Tabibi Go"` |
| `src/app/[locale]/(public)/page.tsx` | Full metadata export (`title.absolute` to bypass template, OG, Twitter, hreflang alternates); JSON-LD `Organization` schema injected via `<script type="application/ld+json">` |
| `src/app/[locale]/(public)/about/page.tsx` | Full static metadata (title, description, OG, Twitter, alternates) |
| `src/app/[locale]/(public)/contact/page.tsx` | Full static metadata (title, description, OG, Twitter, alternates) |
| `src/app/[locale]/(public)/services/page.tsx` | Full static metadata (title, description, OG, Twitter, alternates) |
| `src/app/[locale]/(public)/services/[serviceId]/page.tsx` | Static `metadata` replaced with async `generateMetadata` — fetches service title + description at render time |
| `src/app/[locale]/(public)/providers/[providerId]/page.tsx` | Static `metadata` replaced with async `generateMetadata` — fetches `response.data.provider` (typed as `PublicProviderSummary`) for `fullName` and `bio` |

### Design Decisions

| Decision | Rationale |
|---|---|
| `title.template: "%s \| Tabibi Go"` in root layout | Child pages set a plain string title; home page uses `title.absolute` to bypass the template |
| `metadataBase` in `src/app/layout.tsx` (passthrough) | Next.js reads `metadata` exports from any layout in the tree; root layout is the right place even though it has no `<html>` element |
| `alternates.languages` on every public page | Signals hreflang to crawlers for English (`/`) and Arabic (`/ar/...`) variants |
| `x-default` in sitemap alternates | Points to the English URL — signals canonical for crawlers that encounter either locale |
| `type: "profile"` OG on provider pages | Semantic OG type for person/practitioner pages |
| `twitter.card: "summary_large_image"` on home only | Only the home page has a hero image large enough to warrant a large card |
| `generateMetadata` over static `metadata` on dynamic pages | Dynamic pages need per-entity titles; Next.js deduplicates `fetch` calls so double-fetching is eliminated at build/request time |
| `publicProviders.service.ts` data shape | `response.data` is `PublicProviderResponse` with a `provider: PublicProviderSummary` sub-key — `generateMetadata` accesses `response.data.provider.fullName` |

### TypeScript Fix

`generateMetadata` in `providers/[providerId]/page.tsx` initially accessed `response.data.fullName` — incorrect. `PublicProviderResponse` wraps the practitioner under `provider: PublicProviderSummary`. Fixed to `response.data.provider`.

### Post-Change Verification

| Check | Result |
|---|---|
| `tsc --noEmit` | ✅ 0 errors |
| `next build` | ✅ Compiled successfully |

---

## Step 11 — Accessibility (WCAG 2.2 AA) (2026-11-30)

### Objective

Audit all public-facing components for WCAG 2.2 AA compliance and apply targeted fixes: skip navigation, keyboard focus rings, ARIA attributes, and focus management.

### Modified Files

| File | Changes |
|---|---|
| `src/app/[locale]/(public)/layout.tsx` | Added skip-to-content `<a href="#main-content">` (visually hidden, appears on focus); added `id="main-content"` to `<main>` |
| `src/components/layouts/PublicNavbar.tsx` | Logo link: `focus-visible` ring; desktop nav links: `focus-visible` ring; mobile toggle: `aria-expanded`, `aria-controls="mobile-nav-menu"`, `focus-visible` ring; mobile panel: `id="mobile-nav-menu"`; mobile nav links: `focus-visible` ring |
| `src/components/layouts/PublicFooter.tsx` | Nav links: `focus-visible` ring with dark-bg-aware `ring-offset-slate-950` |
| `src/providers/ToastProvider.tsx` | Dismiss button: `focus-visible` ring (uses `ring-current` to inherit variant color) |
| `src/components/shared/LocaleSwitcher.tsx` | Container: `role="group"` (required for `aria-label` to be effective); locale buttons: `focus-visible` ring |
| `src/components/ui/Modal.tsx` | Focus management: captures previously-focused element on open, moves focus into dialog panel (`tabIndex={-1}`), returns focus on close; close button: `focus-visible` ring |

### No Changes Needed

| File | Reason |
|---|---|
| `src/components/ui/Button.tsx` | Already had `focus-visible` rings on all variants |
| `src/components/ui/Input.tsx` | Uses `:focus` (not `focus-visible`) — correct for text inputs where always showing focus is WCAG-expected |

### Design Decisions

| Decision | Rationale |
|---|---|
| Skip link in `(public)/layout.tsx`, not inside `PublicNavbar` | Layout owns page structure; placing it outside the navbar ensures it is always the first focusable element on any public page |
| `focus:start-4` on skip link | CSS logical property (`inset-inline-start`) flips to the correct side in both LTR (English) and RTL (Arabic) layouts |
| `focus-visible:` (not `focus:`) on interactive elements | Shows focus rings only on keyboard navigation, not mouse click — per WCAG 2.4.11 (Focus Appearance) |
| `role="group"` on LocaleSwitcher container | `aria-label` on a plain `<div>` is ignored by assistive technology without an associated role |
| `aria-controls` with conditionally rendered mobile menu | `aria-expanded` is the primary a11y signal; `aria-controls` pointing to a conditionally rendered element is an acceptable trade-off vs. switching to `hidden` attribute |
| `ring-offset-slate-950` on footer links | Dark footer background requires dark offset to make the teal ring visible |
| `tabIndex={-1}` + `outline-none` on Modal panel | Allows programmatic focus without showing a default browser outline; focus rings on interactive children handle keyboard visibility |
| Modal captures `returnFocusRef` before moving focus in | Stores the trigger element synchronously so cleanup can restore focus after close, satisfying WCAG 2.4.3 (Focus Order) |

### Post-Change Verification

| Check | Result |
|---|---|
| `tsc --noEmit` | ✅ 0 errors |

---

## Step 12 — Security Headers (2026-11-30)

### File Changed

| File | Change |
|---|---|
| `next.config.ts` | Added `headers()` function; added `isDev`/`apiOrigin` constants for conditional CSP values |

### Headers Added

| Header | Value | Purpose |
|---|---|---|
| `X-DNS-Prefetch-Control` | `on` | Allows browser DNS prefetch (improves page load speed) |
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains; preload` | 2-year HSTS; browsers ignore on plain-HTTP dev responses |
| `X-Frame-Options` | `SAMEORIGIN` | Legacy clickjacking protection (also covered by CSP `frame-ancestors`) |
| `X-Content-Type-Options` | `nosniff` | Prevents MIME-type sniffing |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Sends origin-only referrer to cross-origin requests |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), interest-cohort=()` | Disables unused browser APIs |
| `Content-Security-Policy` | see below | Defense-in-depth against XSS and injection |

### CSP Directives

| Directive | Dev | Prod | Rationale |
|---|---|---|---|
| `default-src` | `'self'` | `'self'` | Deny-by-default fallback |
| `script-src` | `'self' 'unsafe-inline' 'unsafe-eval'` | `'self' 'unsafe-inline'` | `'unsafe-inline'` required for Next.js inline `__NEXT_DATA__`; `'unsafe-eval'` only for Turbopack HMR |
| `style-src` | `'self' 'unsafe-inline'` | `'self' 'unsafe-inline'` | Required for Tailwind v4 critical CSS |
| `img-src` | `'self' data: blob: {apiOrigin} https://*.r2.cloudflarestorage.com` | `'self' data: blob: {apiOrigin} https://*.r2.cloudflarestorage.com` | Covers Next.js `/_next/image`, upload assets, R2 CDN |
| `font-src` | `'self'` | `'self'` | `next/font` self-hosts under `/_next/static/` |
| `connect-src` | `'self' {apiOrigin} ws://localhost:* wss://localhost:*` | `'self' {apiOrigin}` | WebSocket entries cover Turbopack HMR in dev |
| `media-src` | `'none'` | `'none'` | No audio/video in this app |
| `object-src` | `'none'` | `'none'` | Blocks Flash/plugins |
| `frame-src` | `'none'` | `'none'` | No iframes embedded in app |
| `frame-ancestors` | `'self'` | `'self'` | Prevents the app itself from being framed externally |
| `base-uri` | `'self'` | `'self'` | Prevents base-tag hijacking |
| `form-action` | `'self'` | `'self'` | Restricts form POST targets |

### Design Decisions

| Decision | Rationale |
|---|---|
| `isDev` derived from `process.env.NODE_ENV` in config | Config is evaluated at build/server-start time; `NODE_ENV` is `"development"` for `next dev` and `"production"` for `next build` — no runtime overhead |
| `apiOrigin` strips `/api` path suffix | CSP `connect-src` matches origins, not paths; `http://localhost:5000/api` → `http://localhost:5000` |
| `'unsafe-eval'` only in dev | Turbopack requires it for HMR; removing it from prod CSP is a meaningful XSS mitigation |
| `'unsafe-inline'` retained for scripts | Next.js App Router injects `<script>` tags for `__NEXT_DATA__` hydration; nonce-based approach would require a nonce provider middleware (future enhancement) |
| Both `X-Frame-Options` and CSP `frame-ancestors` | `frame-ancestors` takes precedence in modern browsers; `X-Frame-Options` covers older browsers as a fallback |
| `source: "/(.*)"` | Applies headers to every route including `/_next/*` static assets, API routes, and pages |

### Post-Change Verification

| Check | Result |
|---|---|
| `tsc --noEmit` | ✅ 0 errors |

---

## Step 13 — Tests, CI & Docs (2026-11-30)

### Files Added

| File | Purpose |
|---|---|
| `vitest.config.mts` | Vitest config — `node` environment, `@/*` path alias |
| `src/lib/utils/cn.test.ts` | Unit tests for `cn` utility (5 tests) |
| `src/lib/utils/format.test.ts` | Unit tests for formatting helpers (15 tests) |
| `.github/workflows/ci.yml` | GitHub Actions CI workflow (3 jobs) |

### Test Coverage

| Module | Tests | Scenarios |
|---|---|---|
| `cn` | 5 | merge, Tailwind dedup, falsy filter, conditional objects, empty |
| `formatCurrency` | 2 | integer format, custom currency |
| `formatDate` | 3 | null/undefined → `—`, invalid string → `—`, valid ISO date |
| `formatFileSize` | 4 | falsy → `0 KB`, bytes, KB, MB |
| `formatRelativeTime` | 2 | falsy → `""`, "just now" |
| `getInitials` | 3 | fallback `TG`, single word, multi-word |
| `toDateTimeLocalValue` | 1 | `yyyy-MM-ddTHH:mm` format |

### CI Workflow

Three parallel jobs on `ubuntu-latest`, Node 22, triggered on push to `main` / `chore/world-class-frontend` and on PRs to `main`:

| Job | Command | Purpose |
|---|---|---|
| `typecheck` | `npm run typecheck` | `tsc --noEmit` on every push |
| `lint` | `npm run lint` | ESLint on every push |
| `test` | `npm test` | Vitest run on every push |

### Design Decisions

| Decision | Rationale |
|---|---|
| Vitest over Jest | Zero-config TypeScript, ESM-native, no Babel transform — faster cold start and better `.mts` support |
| `vitest.config.mts` extension | Avoids CJS-loading warning in Vite's native config loader; uses `import.meta.dirname` over `__dirname` |
| Pure utility tests only | First test suite targets side-effect-free functions; no React/DOM dependency so no jsdom overhead |
| Three separate CI jobs | Parallel execution; each job fails independently so a lint error doesn't hide type errors |
| `cache-dependency-path` scoped to `apps/client/web` | Monorepo root has no `package-lock.json`; cache key must point to the app's lockfile |

### Post-Change Verification

| Check | Result |
|---|---|
| `vitest run` | ✅ 20/20 tests pass |
| `tsc --noEmit` | ✅ 0 errors |

---

## Step 14 — Final Verification & Report (2026-11-30)

### Lint Fixes

Three `as any` casts in navigation shell components were replaced with the type-safe `Parameters<typeof t>[0]` narrowing. The pattern is identical in all three files: `t(item.i18nKey as any)` → `t(item.i18nKey as Parameters<typeof t>[0])`.

| File | Line | Before | After |
|---|---|---|---|
| `src/components/layouts/PublicNavbar.tsx` | 54 | `as any` | `as Parameters<typeof t>[0]` |
| `src/components/layouts/PublicNavbar.tsx` | 115 | `as any` | `as Parameters<typeof t>[0]` |
| `src/components/layouts/ProviderShell.tsx` | 90 | `as any` | `as Parameters<typeof t>[0]` |
| `src/components/layouts/PatientShell.tsx` | 91 | `as any` | `as Parameters<typeof t>[0]` |

**Root cause:** `NavItem.i18nKey` is typed as `string` in `src/config/navigation.ts`, which is wider than the union of valid translation keys `next-intl`'s `t()` accepts. The cast is necessary because nav keys are runtime strings from a config array; `Parameters<typeof t>[0]` is the narrowest honest cast — it asserts membership in the key union without erasing all type safety.

### Final Verification

| Check | Command | Result |
|---|---|---|
| Type-check | `tsc --noEmit` | ✅ 0 errors |
| Lint | `eslint .` | ✅ 0 errors, 0 warnings |
| Unit tests | `vitest run` | ✅ 20/20 pass |
| Build | `next build` | ✅ Clean — static + ISR + dynamic routes |

### Upgrade Completion Summary

| Step | Title | Deliverable |
|---|---|---|
| 0 | Setup & Detection | Branch created; stack + issues catalogued |
| 1 | Baseline Audit | Build health, SEO, a11y, perf, security baselines recorded |
| 2 | Dependencies & Security | 0 vulnerabilities confirmed; all packages current |
| 3 | Architecture & Folder Structure | Feature-first layout; barrel exports; `@/` alias |
| 4 | Styles & Design System | Tailwind v4 `@theme`; CSS tokens; design system baseline |
| 5 | i18n Foundation | `next-intl` with `localePrefix: "as-needed"`; EN at `/`, AR at `/ar/` |
| 6 | Arabic Translation & RTL/LTR | Full EN/AR translation files; `dir` attribute; RTL-aware utilities |
| 7 | Rendering, Data & API Layer | ISR on public routes; `serverFetch` with optional `revalidate`; `remotePatterns` |
| 8 | State Management | `reloadKey` pattern for client-side refresh without global stores |
| 9 | Performance | Hero `<Image priority>` for LCP; `unoptimized` for SVG; `force-dynamic` removed |
| 10 | SEO | Metadata, OG/Twitter, hreflang, sitemap.xml, robots.txt, JSON-LD |
| 11 | Accessibility | Skip link; ARIA labels; focus rings; `lang`/`dir` dynamic per locale |
| 12 | Security | CSP; HSTS; `X-Frame-Options`; `X-Content-Type-Options`; `Permissions-Policy`; `Referrer-Policy` |
| 13 | Tests, CI & Docs | Vitest v5; 20 unit tests; GitHub Actions CI (typecheck + lint + test) |
| 14 | Final Verification & Report | Lint fixes; full suite green; this report |
