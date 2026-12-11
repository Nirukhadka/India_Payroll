# Payroll Inputs > Reimbursement Comparison — GreytHR vs IndiaPay

## 1. GreytHR Reference Inspection
- **Status:** **BLOCKED** (browser subagent quota exhausted; pending reset).

## 2. IndiaPay Functional Lifecycle, Security & Payroll Integration (`reimbursementsAcceptance.test.ts`: 2 pass, 0 fail, 11 assertions)

| Area | Status | Evidence / Notes |
|------|--------|------------------|
| Categories & seeding | **PASS** | `seedDefaultCategories` + `listCategories` verified (`reimbursementsAcceptance.test.ts`). |
| Draft → Edit → Submit & validation | **PASS** | `saveClaim` supports draft creation, editing, submission, and rejects `claimAmount <= 0`. |
| Manager & Finance approval/rejection | **PASS** | `managerReviewClaim` & `financeReviewClaim` enforce mandatory `rejectionReason` on `REJECT` and block invalid state transitions. |
| Security, RBAC & workspace isolation | **PASS** | Non-admin `financeReviewClaim` and cross-workspace `listWorkspaceClaims` blocked; `auditLogs` created. |
| Payroll integration | **PASS** | Approved claims (`APPROVED_FOR_PAYROLL` / `SETTLED`) are tracked via `reimbursements.ts` & `payrollReimbursementHelper.ts`. |

## 3. Visual Parity & Responsive Acceptance (`1440×900`, `1280×800`, `390×844`, `320×700`)
- **Visual Parity:** **BLOCKED** (pending GreytHR REA inspection).
- **Responsive Acceptance:** **BLOCKED** (pending browser quota reset).
- **Overall Status:** **PARTIAL / BLOCKED** (Backend functional acceptance: **PASS**; GreytHR REA & Browser acceptance: **BLOCKED**).
