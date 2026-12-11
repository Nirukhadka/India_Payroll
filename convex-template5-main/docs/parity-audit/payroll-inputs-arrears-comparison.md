# Payroll Inputs > Arrears Comparison — GreytHR vs IndiaPay

## 1. GreytHR Reference Inspection
- **Status:** **BLOCKED** (browser subagent quota exhausted; pending reset).

## 2. IndiaPay Functional Acceptance, Calculation & Payroll Integration (`arrearsAcceptance.test.ts`: 1 pass, 0 fail, 7 assertions)
- **Route:** `/en/admin/payroll/arrears` (`apps/app/src/app/[locale]/(admin)/admin/payroll/arrears/page.tsx`)
- **Backend:** `packages/backend/convex/payrollInputsBatch2.ts` (`listArrears`, `addArrear`, `processArrear`, `deleteArrear`)

| Area | Status | Evidence / Notes |
|------|--------|------------------|
| Arrear creation, listing, processing & deletion | **PASS** | `addArrear`, `listArrears`, `processArrear` (`status: "processed"`), `deleteArrear` verified (`arrearsAcceptance.test.ts`). |
| Admin authorization, session & workspace isolation | **PASS** | `requireActiveSession`, non-admin `addArrear`, and cross-workspace `listArrears` blocked. |
| Audit logging | **PASS** | `payroll.arrear_added`, `payroll.arrear_processed`, `payroll.arrear_deleted` in `payrollInputsBatch2.ts`. |

## 3. Visual Parity & Responsive Acceptance (`1440×900`, `1280×800`, `390×844`, `320×700`)
- **Visual Parity:** **BLOCKED** (pending GreytHR REA inspection).
- **Responsive Acceptance:** **BLOCKED** (pending browser quota reset).
- **Overall Status:** **PARTIAL / BLOCKED** (Backend functional acceptance: **PASS**; GreytHR REA & Browser acceptance: **BLOCKED**).
