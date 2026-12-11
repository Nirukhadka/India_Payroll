# Payroll > Process Comparison — GreytHR vs IndiaPay

## 1. GreytHR Reference Inspection
- **Status:** **BLOCKED** (browser subagent quota exhausted; pending reset).

## 2. IndiaPay Audit & Backend Functional Acceptance
- **Route:** `/en/admin/payroll/process` (`apps/app/src/app/[locale]/(admin)/admin/payroll/process/page.tsx`)
- **Backend:** `packages/backend/convex/payroll.ts`, `packages/backend/convex/payrollLifecycle.ts`
- **Backend Tests:**
  - `payrollLifecycle.test.ts` + `payrollRolloverBusinessAcceptance.test.ts` + `p2Batch1MakerChecker.test.ts`: **10 pass, 0 fail, 149 assertions** (`exit 0`).
  - **Fixture Fix:** Updated `payrollLifecycle.test.ts` to insert valid `authSessions` records via `withSession(t, userId)` instead of synthetic `sess_${userId}` strings, satisfying `requireActiveSession` without weakening production checks.
- **Frontend Typecheck (`apps/app` `bun run typecheck`):** **exit 0**.

| Area | Status | Evidence / Notes |
|------|--------|------------------|
| Payroll run creation, rollover, statutory TDS/EPF/ESI, Maker-Checker & locking | **PASS** | Verified in `payrollRolloverBusinessAcceptance.test.ts` & `p2Batch1MakerChecker.test.ts` (8/8 pass). |
| End-to-end payroll lifecycle, immutability & financial integrity | **PASS** | Verified in `payrollLifecycle.test.ts` (2/2 pass). |

## 3. Visual Parity & Browser Acceptance (`1440×900`, `1280×800`, `390×844`, `320×700`)
- **Visual Parity:** **BLOCKED** (pending GreytHR REA inspection).
- **Browser Acceptance:** **BLOCKED** (pending browser quota reset).
- **Overall Status:** **PARTIAL / BLOCKED** (Backend functional acceptance: **PASS**; GreytHR REA & Browser acceptance: **BLOCKED**).
