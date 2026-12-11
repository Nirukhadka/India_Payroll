# OTP Root Cause Analysis

- **Observed Error:** `"Invalid or expired code. Please try again."` on `/en/login` when submitting an OTP code.
- **Findings:**
  1. `OllastackOTP.ts` configures `id: "resend-otp"`, `maxAge: 300` (5 minutes), and `generateSixDigitOtp()`.
  2. `EmailOtpSignin` (`apps/app/src/components/email-otp-signin.tsx`) trimmed `emailVal` without lowercasing (`trim()` only), which can mismatch normalized identifiers if mixed-case email is entered.
  3. Live inbox receipt and code entry on `http://192.168.0.140/en/login` require an authorized test inbox to retrieve the latest 6-digit code.
