# Payroll Inputs > Stop Salary Processing Comparison — GreytHR vs IndiaPay

## 1. GreytHR Reference Inspection
- **Status:** **BLOCKED** (browser subagent quota exhausted; pending reset).

## 2. IndiaPay Functional Acceptance (`stopSalaryAcceptance.test.ts`: 1 pass, 0 fail, 9 assertions)
- **Route:** `/en/admin/payroll/stop-salary` (`apps/app/src/app/[locale]/(admin)/admin/payroll/stop-salary/page.tsx`)
- **Backend:** `packages/backend/convex/payrollInputsBatch2.ts` (`listStopSalary`, `addStopSalary`, `releaseStopSalary`, `deleteStopSalary`)

| Area | Status | Evidence / Notes |
|------|--------|------------------|
| Stop & resume salary processing | **PASS** | `addStopSalary`, `listStopSalary`, `deleteStopSalary` verified (`stopSalaryAcceptance.test.ts`). |
| Employment & ESS preservation | **PASS** | Stopping salary processing preserves `employee.status === "active"` (`stopSalaryAcceptance.test.ts`). |
| Admin authorization, session & workspace isolation | **PASS** | `requireActiveSession`, non-admin `addStopSalary`, and cross-workspace `listStopSalary` blocked. |
| Audit logging | **PASS** | `payroll.stop_salary_added` and `payroll.stop_salary_deleted` audit events verified (`stopSalaryAcceptance.test.ts`). |

## 3. Visual Parity & Responsive Acceptance (`1440×900`, `1280×800`, `390×844`, `320×700`)
- **Visual Parity:** **BLOCKED** (pending GreytHR REA inspection).
- **Responsive Acceptance:** **BLOCKED** (pending browser quota reset).
- **Overall Status:** **PARTIAL / BLOCKED** (Backend functional acceptance: **PASS**; GreytHR REA & Browser acceptance: **BLOCKED**).
