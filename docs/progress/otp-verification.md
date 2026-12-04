# OTP email verification — handoff

## Done
- Reused existing Client API OTP stack (`OTPCode`, `otp.service`, `/auth/otp/*`). Did not rebuild it.
- Registration no longer issues a session. Email OTP verify issues the cookie + tokens.
- Auth middleware blocks accounts that have an email but are not verified (`UNVERIFIED`). Admin MFA untouched.
- Gmail SMTP (`SMTP_EMAIL` / `SMTP_APP_PASSWORD`) sends a Tabibi Go branded template. OTP is hashed (HMAC) and never returned in API JSON.
- Frontend register (patient + provider) → `/auth/verify`; login `UNVERIFIED` auto-requests OTP; verify then `finishAuth`.

## Endpoints
- `POST /api/auth/register` — `{ fullName, email, phone, password, role }` → `{ success, data: { user } }` (no cookie)
- `POST /api/auth/otp/request` (alias `/send-verification-otp`) — `{ email }` → `{ success, message }`
- `POST /api/auth/otp/verify` (alias `/verify-email`) — `{ email, code }` → `{ success, data: { user, tokens } }` + session cookie
- `POST /api/auth/login` — unverified → `403 UNVERIFIED` with `{ data: { email } }`

## Tests (19/19 passed)
- Gmail SMTP branded delivery to the configured mailbox.
- Incorrect / expired / reused OTP, max attempts, 60s resend cooldown.
- Unverified login blocked; `/me` 403 `UNVERIFIED`; session works after verify.
- Patient and provider `POST /register` (no cookie) → OTP verify issues `jwt` → login 200.
- Duplicate OTP request returns 429.

## Next
- Manual browser QA of register → inbox → 6-digit paste/auto-advance → home, AR/EN.
