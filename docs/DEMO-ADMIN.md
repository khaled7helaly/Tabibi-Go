# Admin API: a 10-minute demo for the defense

For Khaled. Before: run the seeds in the order of `docs/SEEDS.md` (with `-- --reset`), log in once in Postman as the
owner (the login script finishes two-factor by itself), and open the Postman Console.

| Minute | Show | Postman request(s) | The rule it proves |
|---|---|---|---|
| 0 to 1 | The API is up and follows the schema | Z1 Health | `schemaVersion` = 2 (the contract with the Client API) |
| 1 to 2 | Secure login | 2 Login (two-factor step), F-folder Refresh, 37 wrong current password | 5-minute access token, rotating HttpOnly refresh cookie, two-factor for owner and super-admin, password asked again for sensitive actions |
| 2 to 3 | Roles and permissions | G6, G8, G11 (Omar with and without permissions, Sara) | each dashboard section appears only for who may see it; permissions are read from the database on every request |
| 3 to 5 | Provider review | D19 (missing syndicate card), D21 (DOCUMENTS_NOT_APPROVED), D26 / D28 (NOT_READY_TO_APPROVE), D31 approve | approval only when every required document is approved and an interview passed, in one transaction; the provider is notified (show the row in Compass `notifications`) |
| 5 to 6 | Patient identity | M5 queue, M8 detail (masked phone, no health data), M12 approve | privacy: no health information, no full address, masked phone |
| 6 to 7 | Services | V7 queue, V31 wrong checklist size, V32 + V33 pass and approve (the card appears), V37 failed exam rejects | the exam result is computed from the checklist, never typed |
| 7 to 9 | Money | L19 pending top-ups, L23 record (balance +200 EGP exactly), L42 same requestId twice (409), L46 reconciliation ok | money lives only in the append-only ledger; every change is one transaction; idempotency keys stop double posting |
| 9 to 10 | Bookings and reports | W27 booking detail (commission entry, no address), W39 + W40 (commission in the overview = sum of the revenue series) | read-only monitoring, Egypt dates, piastres vs EGP named in every field |

If time is short, keep 3 to 5 (provider review) and 7 to 9 (money): they show transactions, conditional updates
(409) and the audit log (`GET /audit-logs`).
