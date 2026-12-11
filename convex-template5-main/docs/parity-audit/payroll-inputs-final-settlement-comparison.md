# Payroll Inputs > Final Settlement Comparison — GreytHR vs IndiaPay

## 1. GreytHR Reference Inspection
- **Status:** **BLOCKED** (browser subagent quota exhausted; pending reset).

## 2. IndiaPay Functional Workflow, Calculation Correctness, Security & Payroll Integration (`fnfSettlement.test.ts`: 3 pass, 0 fail, 43 assertions)
- **Route:** `/en/admin/payroll/final-settlement` (`apps/app/src/app/[locale]/(admin)/admin/payroll/final-settlement/page.tsx`, `fnf-settlement-wizard.tsx`)
- **Backend:** `packages/backend/convex/fnfSettlement.ts` (`previewFnfSettlement`, `calculateFnfSettlement`, `updateFnfSettlement`, `listFnfSettlements`, `getFnfSettlementStatement`, `getMyFnfSettlement`, `approveFnfSettlement`, `cancelFnfSettlement`)

| Area | Status | Evidence / Notes |
|------|--------|------------------|
| Mid-month exit, salary revisions, LOP, leave encashment, gratuity, loans, incentives | **PASS** | Verified end-to-end in `fnfSettlement.test.ts` (Test 1). |
| Missing salary structure, disabled leave encashment, last-day exit & cancellation | **PASS** | Verified in `fnfSettlement.test.ts` (Test 2). |
| Regular payroll & F&F reconciliation (double-payment prevention) | **PASS** | Verified in `fnfSettlement.test.ts` (Test 3). |

## 3. Visual Parity & Responsive Acceptance (`1440×900`, `1280×800`, `390×844`, `320×700`)
- **Visual Parity:** **BLOCKED** (pending GreytHR REA inspection).
- **Responsive Acceptance:** **BLOCKED** (pending browser quota reset).
- **Overall Status:** **PARTIAL / BLOCKED** (Backend & F&F calculations: **PASS**; GreytHR REA & Browser acceptance: **BLOCKED**).
