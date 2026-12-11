# Payroll Inputs > Resettlement Comparison — GreytHR vs IndiaPay

## 1. GreytHR Reference Inspection
- **Status:** **BLOCKED** (browser subagent quota exhausted; pending reset).

## 2. IndiaPay Functional Workflow, Security & Payment Safeguards (`resettlementAcceptance.test.ts`: 1 pass, 0 fail, 8 assertions)
- **Route:** `/en/admin/payroll/resettlement` (`apps/app/src/app/[locale]/(admin)/admin/payroll/resettlement/page.tsx`)
- **Backend:** `packages/backend/convex/payrollInputsBatch2.ts` (`listResettlements`, `addResettlement`, `deleteResettlement`)

| Area | Status | Evidence / Notes |
|------|--------|------------------|
| Reason & date validation | **PASS** | `addResettlement` rejects empty `reason` / `resettlementDate` (`resettlementAcceptance.test.ts`). |
| Create, list & delete resettlements | **PASS** | `addResettlement`, `listResettlements`, `deleteResettlement` verified (`resettlementAcceptance.test.ts`). |
| Admin authorization, session & workspace isolation | **PASS** | `requireActiveSession`, non-admin `addResettlement`, and cross-workspace `listResettlements` blocked. |
| Audit logging | **PASS** | `payroll.resettlement_added` audit event verified (`resettlementAcceptance.test.ts`). |

## 3. Visual Parity & Responsive Acceptance (`1440×900`, `1280×800`, `390×844`, `320×700`)
- **Visual Parity:** **BLOCKED** (pending GreytHR REA inspection).
- **Responsive Acceptance:** **BLOCKED** (pending browser quota reset).
- **Overall Status:** **PARTIAL / BLOCKED** (Backend functional acceptance: **PASS**; GreytHR REA & Browser acceptance: **BLOCKED**).
