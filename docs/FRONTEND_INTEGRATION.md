# Frontend Integration Documentation - Tabibi Go Admin API

This document provides the integration guide for the Frontend team to interact with the Tabibi Go Admin API.

## 1. API Conventions

- **Base URL:** The API is mounted at `/api/v1/`.
- **Authentication:** 
    - Uses JWT access tokens in the JSON response body and refresh tokens in HttpOnly cookies.
    - Refresh tokens are rotated automatically (`POST /api/v1/auth/refresh`).
    - CORS origins must be configured in `CORS_ORIGINS`.
- **Role/Permissions:**
    - Staff roles: `owner`, `super-admin`, `admin`, `staff`.
    - Permissions: Manageable via `GET /api/v1/staff/:id` and updated via `PATCH`.
    - Authorization check: `GET /api/v1/auth/me` returns current user and permissions.
- **Errors:** 
    - Always return `{ status: 'fail', message: '...' }` or `{ status: 'error', message: '...' }`.
    - Use HTTP status codes: `400` (Bad Request), `401` (Unauthorized), `403` (Forbidden), `409` (Conflict), `429` (Too Many Requests).
- **Rate Limiting:** Global rate limiting applies (`300` requests per 10 minutes default).
- **Timezone:** All timestamps are in UTC, and reporting services handle Egypt timezone conversion as needed.
- **Money:** Always handle amounts in integer **piastres** (1 EGP = 100 piastres).

## 2. Authentication Flow

1.  **Login:** `POST /api/v1/auth/login` (`email`, `password`).
    - If `mfaRequired: true`, store `mfaToken` and prompt for 6-digit code.
    - If `mfaSetupRequired: true`, store `mfaToken` and prompt for MFA enrollment.
2.  **MFA Verification:** `POST /api/v1/auth/mfa/verify` (`mfaToken`, `code`).
3.  **Refresh:** If the access token expires, call `POST /api/v1/auth/refresh` (no body, sends cookie automatically).
4.  **Logout:** `POST /api/v1/auth/logout`.

## 3. Key Feature Integration Examples

### Dashboard
- **Endpoint:** `GET /api/v1/dashboard`
- **Frontend Usage:** Load this initially to determine which sections to display. Use `section.unavailable` flag to handle partial failures gracefully (don't crash the whole page).

### Provider Applications
- **Review Workflow:** 
    - `GET /provider-applications` (status: 'submitted', 'under_review', 'interview_required', 'approved', 'rejected').
    - Documents have `status` (pending, approved, rejected).
    - Interview/Practical Exam scheduling: `POST /provider-applications/:id/interviews` / `exams`.

### Service Access (Provider Service)
- **Status Queue:** `GET /service-accesses` (status: 'open', 'requested', 'in_assessment').
- **Practical Exam Checklist:** `GET /service-accesses/:id` details the checklist for practical exams.
- **Action Workflow:** `scheduleExam` -> `completeExam` -> `approveAccess`.

### Balance & Ledger
- **Piastres:** All `amount` fields (ledger entries, top-ups, adjustments) are in piastres.
- **Adjustment:** Use for manual corrections with a clear `reason` and `requestId` (if applicable).
- **Reconciliation:** Check `GET /balance/reconciliation` periodically to monitor for balance discrepancies.

## 4. UI Best Practices

- **Security:**
    - Always ask for the `currentPassword` in sensitive actions (create staff, update permissions/roles, adjust balance, record top-ups, change password, revoke access).
    - MFA tokens and TOTP setup secrets must be handled securely in memory (never localStorage).
- **Loading:**
    - Use `Promise.all` for parallel data fetching where possible.
    - Use `catchAsync` patterns on the backend to propagate errors predictably.
- **Reporting:**
    - Timezone: Egypt (UTC+2/3) is used; reports handle zero-filling for missing series data.

## 5. Security Checklist for Frontend

- [ ] **No Secrets:** Never store sensitive keys or credentials in client-side storage.
- [ ] **MFA:** MFA is enforced for Owner/Super-Admin roles. Ensure the enrollment flow is clear and forced upon first login.
- [ ] **Session Management:** The frontend should handle `401` errors by attempting `POST /api/v1/auth/refresh` and, if that fails, redirecting to the login page.
- [ ] **Data Masking:** Booking details (phone numbers, addresses, health info) are masked on the server. Frontend must adhere to these visibility rules.

---
*For more technical details, refer to `SCHEMA.md` and the Postman collection.*
