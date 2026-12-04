# Client Landing API Integration Handoff

## Completed
- Landing provider cards now use the public Client API list, show only approved active rated profiles, and link to localized public profiles.
- Landing search uses active service categories and public service discovery; marketing service cards remain static.
- Existing provider-profile auth-return behavior and provider registration intent remain unchanged.
- Added the small Client API public provider-list endpoint; no Admin API or booking flow changes.

## API contracts
- `GET /api/providers/public?page=1&limit=4&ratedOnly=true` -> `{ success, data: { providers }, pagination }`.
- `GET /api/services/categories` -> `{ success, data: [...] }`.
- `GET /api/services/discover?search=&city=&categoryId=&page=1&limit=8` -> `{ success, data: [...], pagination }`.
- Public profile: `GET /api/providers/:id`; patient booking creation remains protected at `POST /api/bookings`.

## Files changed
- `apps/client/api/src/controllers/publicProvider.controller.js`
- `apps/client/api/src/routes/publicProvider.routes.js`
- `apps/client/api/BACKEND_DOCUMENTATION.md`
- Landing API and components under `apps/client/web/src/features/landing/`
- `apps/client/web/src/app/[locale]/page.js`
- English and Arabic landing messages
- `apps/client/web/src/features/provider/api/provider-endpoints.js`
- `apps/client/web/src/features/provider/api/provider-server.js`

## Next
- Restart the already-running Client API process so it loads `GET /api/providers/public`; its current process returned 500 for that not-yet-loaded route.
- Validate the provider listing against the connected MongoDB after restart.
- The client has no booking UI yet; keep the public profile's existing authentication return flow until that separate flow is implemented.
