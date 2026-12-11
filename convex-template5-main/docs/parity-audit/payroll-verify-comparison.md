# Payroll > Verify Comparison — GreytHR vs IndiaPay

## 1. GreytHR Reference Inspection
- **Status:** **BLOCKED** (browser subagent quota exhausted; pending reset).

## 2. IndiaPay Audit & Backend Functional Acceptance (`batch4VerifyReconciliation.test.ts`: 1 pass, 0 fail, 12 assertions)
- **Routes:** `/admin/payroll/verify/quick-salary-statement`, `/admin/payroll/verify/payroll-statement`, `/admin/payroll/verify/payroll-differences`
- **Backend Tests:** `packages/backend/convex/batch4VerifyReconciliation.test.ts` (**1 pass, 0 fail, 12 assertions**, `exit 0`).

| Area | Status | Evidence / Notes |
|------|--------|------------------|
| Employee-level & organization-level gross/net reconciliation | **PASS** | Verified in `batch4VerifyReconciliation.test.ts` (TEST 1 & 2). |
| Payroll Differences comparison | **PASS** | Verified in `batch4VerifyReconciliation.test.ts`. |

## 3. Visual Parity & Browser Acceptance (`1440×900`, `1280×800`, `390×844`, `320×700`)
- **Visual Parity:** **BLOCKED** (pending GreytHR REA inspection).
- **Browser Acceptance:** **BLOCKED** (pending browser quota reset).
- **Overall Status:** **PARTIAL / BLOCKED** (Backend reconciliation & differences: **PASS**; GreytHR REA & Browser acceptance: **BLOCKED**).
