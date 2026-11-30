# Tabibi Go – Client Frontend (`apps/client/web`)

Next.js App Router frontend for **Tabibi Go** Patients and Healthcare Providers, connecting to the independent Client Express API (`apps/client/api`).

## Architecture Separation

- `(public)/`: Landing page, service discovery, service details, public provider profiles, about, and contact.
- `(auth)/`: Login, registration, password recovery, OTP verification, and password reset with role-based redirection.
- `(patient)/`: Dedicated Patient layout, sidebar navigation, dashboard, service requests & offer selection, bookings, post-booking chat, notifications, and patient profile/verification.
- `(provider)/`: Dedicated Provider layout, sidebar navigation, dashboard, open request applications & offers, bookings lifecycle, weekly schedule, catalog services, credential documents/onboarding, post-booking chat, notifications, and clinical profile.

> Financial features (Provider Wallet, Balance, Commission Rules, Ledger, Top-Ups, and Payment Gateway) are intentionally deferred and excluded.

## Development Setup

```powershell
cd d:\Khaled-Projects\tabibi-go\apps\client\web
Copy-Item .env.example .env.local
npm install
npm run dev
```

Ensure the Client Express API (`apps/client/api`) is running on port `5000` (`http://localhost:5000/api`).

## Scripts

- `npm run dev` — Start development server on port `3000`
- `npm run typecheck` — Run TypeScript compiler check (`tsc --noEmit`)
- `npm run lint` — Run ESLint
- `npm run build` — Build production Next.js bundle
