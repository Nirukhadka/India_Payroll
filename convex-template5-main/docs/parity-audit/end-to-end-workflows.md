# End-to-End Workflows

- **FBP Lifecycle (Backend):** `fbp.test.ts` — **PASS** (`draft -> submit -> reject -> edit -> resubmit -> approve -> publishedInfo`).
- **FBP Lifecycle (Browser):** **PARTIAL** — Admin `Save Component` (`MEAL_VOUCHER`) succeeded; Employee `/en/salary/fbp-declaration` showed empty state due to workspace context mismatch.
- **IT Declaration:** `declarations.test.ts` — **PASS** (6 pass, 23 assertions).
- **Email OTP:** **PARTIAL** — `POST /api/auth` returned `200 OK` (`{"started":true}`) and transitioned to OTP entry UI; inbox receipt not completed in browser.
