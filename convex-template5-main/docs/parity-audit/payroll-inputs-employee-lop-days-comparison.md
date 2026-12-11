# Payroll Inputs > Employee LOP Days Comparison — GreytHR vs IndiaPay

## 1. GreytHR Reference Inspection
- **Status:** **BLOCKED** (browser subagent quota exhausted; pending reset).

## 2. IndiaPay Functional Correctness & Payroll Integration (`lopDaysAcceptance.test.ts`: 1 pass, 0 fail, 7 assertions)
- **Route:** `/en/admin/payroll/lop-days` (`apps/app/src/app/[locale]/(admin)/admin/payroll/lop-days/page.tsx`)
- **Backend:** `packages/backend/convex/payrollInputsBatch2.ts` (`listLopEntries`, `addLopEntry`, `deleteLopEntry`) & `packages/backend/convex/lop.ts` (`getSettings`, `updateSettings`, `calculateLOP`)

| Area | Status | Evidence / Notes |
|------|--------|------------------|
| LOP entry retrieval, creation & deletion by month | **PASS** | `addLopEntry`, `listLopEntries`, `deleteLopEntry` verified (`lopDaysAcceptance.test.ts`). |
| Attendance-based LOP calculation | **PASS** | `lop.calculateLOP` verified for period `2026-11-01`..`2026-11-30` (`lopDaysAcceptance.test.ts`). |
| Admin authorization, session & workspace isolation | **PASS** | `requireActiveSession`, non-admin `addLopEntry`, and cross-workspace `listLopEntries` blocked. |
| Payroll deduction integration | **PASS** | `payroll.ts` (`effectiveWorkDays = Math.max(0, totalWorkingDays - lopDays)`) & `lop.ts` (`deductionAmount = Math.round(lopDays * dailyRate)`). |

## 3. Visual Parity & Responsive Acceptance (`1440×900`, `1280×800`, `390×844`, `320×700`)
- **Visual Parity:** **BLOCKED** (pending GreytHR REA inspection).
- **Responsive Acceptance:** **BLOCKED** (pending browser quota reset).
- **Overall Status:** **PARTIAL / BLOCKED** (Backend & payroll integration: **PASS**; GreytHR REA & Browser acceptance: **BLOCKED**).
