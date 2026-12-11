# Payroll Inputs > Release Salary Comparison — GreytHR vs IndiaPay

## 1. GreytHR Reference Inspection
- **Status:** **BLOCKED** (browser subagent quota exhausted; pending reset).

## 2. IndiaPay Functional Acceptance, Authorization & Payroll Integration (`releaseSalaryAcceptance.test.ts`: 1 pass, 0 fail, 4 assertions)
- **Route:** `/en/admin/payroll/release-salary` (`apps/app/src/app/[locale]/(admin)/admin/payroll/release-salary/page.tsx`)
- **Backend:** `packages/backend/convex/payrollInputsBatch2.ts` (`listStopSalary`, `addStopSalary`, `releaseStopSalary`)

| Area | Status | Evidence / Notes |
|------|--------|------------------|
| Held salary release (`status: "released"`) | **PASS** | `addStopSalary` → `releaseStopSalary` with `releasedMonth` & `releasedReason` verified (`releaseSalaryAcceptance.test.ts`). |
| Admin authorization, session & workspace isolation | **PASS** | `requireActiveSession`, non-admin `releaseStopSalary`, and cross-workspace `releaseStopSalary` blocked. |
| Audit logging | **PASS** | `auditLogs` entries created on stop & release (`releaseSalaryAcceptance.test.ts`). |

## 3. Visual Parity & Responsive Acceptance (`1440×900`, `1280×800`, `390×844`, `320×700`)
- **Visual Parity:** **BLOCKED** (pending GreytHR REA inspection).
- **Responsive Acceptance:** **BLOCKED** (pending browser quota reset).
- **Overall Status:** **PARTIAL / BLOCKED** (Backend functional acceptance: **PASS**; GreytHR REA & Browser acceptance: **BLOCKED**).
