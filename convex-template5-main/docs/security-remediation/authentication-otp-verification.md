# Authentication & Email OTP Verification

- **Root Cause Identified:** Stale `.next` build on local `:3000` returned `400 Bad Request` for `_next/static/chunks/main-app-f6b1a047beb11b9f.js`, preventing React hydration of `EmailOtpSignin` and causing native `GET /en/login?email=...` reloads.
- **Provider Configuration:** `OLLASTACK_API_TOKEN` and `OLLASTACK_MAILBOX_ID` verified present in Convex (`dev:cheerful-herring-749`).
- **Browser Verification (`http://localhost:3000/en/login`):**
  - `POST http://localhost:3000/api/auth` returned `200 OK` (`{"started":true}`).
  - UI transitioned in-place to `"Code sent to khadkanirmala237@gmail.com"` with `6-digit code` input and `0` console errors.
- **Automated Tests:** `ollastackOtp.test.ts` (2 pass), `resendOtp.test.ts` (6 pass), `authVerification.test.ts` (1 pass), `authRedirection.test.ts` (9 pass).
- **Remaining:** End-to-end inbox OTP receipt and code entry verification in browser.
