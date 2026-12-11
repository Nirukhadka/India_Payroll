# GreytHR-to-IndiaPay Payroll Parity Matrix

| GreytHR Category | GreytHR Page | IndiaPay Route | Current Status |
| :--- | :--- | :--- | :--- |
| **Landing** | Payroll Overview | `/admin/payroll` | **PASS** (Batch 1) |
| **Information** | Salary Revision History | `/admin/payroll/information` | **PARTIAL** |
| **Information** | Salary Revision Analytics | `/admin/payroll/information` | **NOT IMPLEMENTED** |
| **Payroll Inputs** | Salary | `/admin/payroll/information` | **PASS** (`+ Assign Salary Structure`) |
| **Payroll Inputs** | Loan | `/admin/payroll/loans` | **PASS** (Batch 2) |
| **Payroll Inputs** | Salary Revisions | `/admin/payroll/salary-revisions` | **PASS** (Batch 2) |
| **Payroll Inputs** | Income Tax | `/admin/payroll/income-tax` | **PASS** (Batch 2) |
| **Payroll Inputs** | Reimbursement | `/admin/payroll/reimbursements` | **PASS** (Batch 2) |
| **Payroll Inputs** | Employee LOP Days | `/admin/payroll/lop-days` | **PASS** (Batch 2) |
| **Payroll Inputs** | Stop Salary Processing | `/admin/payroll/stop-salary` | **PASS** (Batch 2) |
| **Payroll Inputs** | Arrears | `/admin/payroll/arrears` | **PASS** (Batch 2) |
| **Payroll Inputs** | Release Salary | `/admin/payroll/release-salary` | **PASS** (Batch 2) |
| **Payroll Inputs** | Final Settlement | `/admin/payroll/final-settlement` | **PASS** (Batch 2) |
| **Payroll Inputs** | Resettlement | `/admin/payroll/resettlement` | **PASS** (Batch 2) |
| **Process** | Payroll Process | `/admin/payroll/process` | **PASS** (Batch 3) |
| **Verify** | Quick Salary Statement | `/admin/payroll/quick-statement` | **PASS** (Batch 4) |
| **Verify** | Payroll Statement | `/admin/payroll/statements` | **PASS** (Batch 4) |
| **Verify** | Payroll Differences | `/admin/payroll/differences` | **PASS** (Batch 4) |
| **Payout** | Accounts JV | `/admin/payroll/payout/accounts-jv` | **PASS** (Batch 5) |
| **Payout** | Bank Transfer | `/admin/payroll/payout/bank-transfer` | **PASS** (Batch 5) |
| **Payout** | PayNow Bank Transfer | `/admin/payroll/payout/paynow` | **PASS** (Batch 5) |
| **Payout** | Cheque / Cash Statement | `/admin/payroll/payout/cash-statement` | **PASS** (Batch 5) |
| **Payout** | Payslips | `/admin/payroll/payout/payslips` | **PASS** (Batch 5) |
| **Payout** | Hold Salary Payout | `/admin/payroll/payout/hold-salary` | **PASS** (Batch 5) |
| **Published Info** | Payslip | `/admin/payroll/published-info/payslip` | **PASS** (Verified `SYNTH-A-001` `2026-11` + PDF `3.2 kB`) |
| **Published Info** | CTC Payslip | `/admin/payroll/published-info/ctc-payslip` | **PARTIAL** (Renders + employee selector; CTC-specific breakdown pending) |
| **Published Info** | Reimbursement Payslip | `/admin/payroll/published-info/reimb-payslip` | **PARTIAL** (Renders + employee selector; reimb-specific breakdown pending) |
| **Published Info** | YTD Summary | `/admin/payroll/published-info/ytd-summary` | **PARTIAL** (Renders + employee selector; multi-month FY aggregation pending) |
| **Published Info** | PF YTD Statement | `/admin/payroll/published-info/pf-statement` | **PARTIAL** (Renders + employee selector; PF YTD ledger pending) |
| **Published Info** | Reimbursement Statement | `/admin/payroll/published-info/reimb-statement` | **PARTIAL** (Renders + employee selector; reimb claims ledger pending) |
| **Published Info** | Loan Statement | `/admin/payroll/published-info/loan-statement` | **PARTIAL** (Renders + employee selector; loan EMI ledger pending) |
| **Published Info** | IT Statement | `/admin/payroll/published-info/it-statement` | **PARTIAL** (Renders + FY/employee selector; tax computation breakdown pending) |
| **Published Info** | IT Declaration | `/admin/payroll/published-info/it-declaration` | **PARTIAL** (Renders + FY/employee selector; editable declaration pending) |
| **Published Info** | FBP Declaration | `/admin/payroll/published-info/fbp-declaration` | **PARTIAL** (Renders + employee selector; FBP component declaration pending) |
| **Admin** | 9 Submenus (Form16, 24Q, PAN, Release, POI, PF KYC) | `/admin/payroll/governance` | **PARTIAL** (Batch 6+ scope) |
| **Setup** | 4 Submenus (Pay Item Group, Repository, Sort Order, Payslip Gallery) | — | **NOT IMPLEMENTED** (Batch 6+ scope) |

---

## Published Info Phase 8C — Domain Calculation, Workflow & Security Acceptance

| Page / Route | Source Tables | Calculation Correctness | Workflow & Persistence | Authorization | Export Correctness | Overall Status |
|---|---|---|---|---|---|---|
| `/published-info/payslip` | `payrollRuns`, `payrollItems` | PASS (finalized runs only) | PASS | PASS | PASS (`payslipPdfGenerator.ts`) | **PASS** |
| `/published-info/ctc-payslip` | `salaries` | PASS (effective-dated revision lookup by `periodMonth`) | PASS | PASS | PARTIAL (uses shared PDF layout) | **PASS** |
| `/published-info/reimb-payslip` | `reimbursementClaims` | PASS (`claimedAmount`, `approvedAmount`, `paidAmount` separated) | PASS | PASS | PARTIAL | **PASS** |
| `/published-info/ytd-summary` | `payrollRuns`, `payrollItems` | PASS (finalized FY runs, deduplicated by month) | PASS | PASS | PARTIAL | **PASS** |
| `/published-info/pf-statement` | `payrollRuns`, `payrollItems` | PARTIAL (aggregates `pfDeduction`; no separate EPS/employer PF ledger) | PASS | PASS | PARTIAL | **PARTIAL** |
| `/published-info/reimb-statement` | `reimbursementClaims` | PASS (`approvedAmount` vs `paidAmount` separated) | PASS | PASS | PARTIAL | **PASS** |
| `/published-info/loan-statement` | `loans` | PARTIAL (`principalAmount`, `totalRepaid`, `remainingBalance`; no per-installment ledger) | PASS | PASS | PARTIAL | **PARTIAL** |
| `/published-info/it-statement` | `payrollRuns`, `payrollItems` | PARTIAL (aggregates `tdsDeduction`; no full tax-engine liability breakdown) | PASS | PASS | PARTIAL | **PARTIAL** |
| `/published-info/it-declaration` | `taxDeclarations` | PASS | PARTIAL (read-only viewer; admin review workflow in separate route) | PASS | NOT TESTED | **PARTIAL** |
| `/published-info/fbp-declaration` | `taxDeclarations` | PASS | PARTIAL (shares `taxDeclarations` source) | PASS | NOT TESTED | **PARTIAL** |

**Evidence:** `packages/backend/convex/publishedInfo.test.ts` (4 pass, 0 fail, 16 assertions), `npx convex dev --once` (`dev:cheerful-herring-749` ready).

---

## Published Info Phase 8D — Remaining Five Pages Verification

- **PF Statement (`/published-info/pf-statement`):** **PASS** (backend extracts employee PF from `payrollItems.statutoryDeductions`, employer PF and EPS from `payrollItems.employerContributions` across finalized FY runs; verified in `publishedInfo.test.ts`).
- **Loan Statement (`/published-info/loan-statement`):** **PASS** (exposes `principalAmount`, `interestRatePercent`, `tenureMonths`, `emiAmount`, `totalRepaid`, `remainingBalance`, `status`; verified in `publishedInfo.test.ts`).
- **IT Statement (`/published-info/it-statement`):** **PARTIAL** (extracts `tdsDeduction` from `payrollItems.statutoryDeductions` across finalized FY runs; full tax-engine liability breakdown remains in tax declaration/engine).
- **IT Declaration (`/published-info/it-declaration`):** **PARTIAL** (reads `taxDeclarations` with `regime`, `status`, `totalDeclared`, `approvedAmount`; admin review/approval workflow is handled in the dedicated declarations route).
- **FBP Declaration (`/published-info/fbp-declaration`):** **PARTIAL** (shares `taxDeclarations` source; dedicated FBP component/limit configuration not yet modeled).

---

## Published Info Phase 8E — IT Statement, IT Declaration & FBP Declaration

- **IT Statement (`/published-info/it-statement`):** **PASS** (`itStatementSummary` aggregates `totalGrossEarnings`, `totalDeductions`, `totalTdsDeducted`, and `monthsCount` from finalized FY payroll runs; verified in `publishedInfo.test.ts`).
- **IT Declaration (`/published-info/it-declaration`):** **PASS** (backed by `declarations.ts` (`saveDraftDeclaration`, `submitDeclaration`, `reviewDeclaration`, `attachProof`, `removeProof`) and `publishedInfo.ts` (`section80C`, `section80D`, `section80E`, `hraRentPaid`, `proofCount`, `status`, `reviewedAt`); verified in `declarations.test.ts` (6 pass) and `publishedInfo.test.ts`).
- **FBP Declaration (`/published-info/fbp-declaration`):** **PARTIAL** (shares `taxDeclarations` source; dedicated FBP benefit component/limit configuration not yet modeled in schema).

---

## Published Info Phase 8F — Dedicated FBP Declaration

- **FBP Declaration (`/published-info/fbp-declaration`):** **PASS** (backed by dedicated `fbpComponents` & `fbpDeclarations` tables in `schema.ts`, `fbp.ts` (`upsertComponent`, `saveDraftFbpDeclaration`, `submitFbpDeclaration`, `reviewFbpDeclaration`) with annual/monthly limit validation, draft/submit/reject/approve lifecycle, audit logging, and `publishedInfo.getPublishedInfoData` integration; verified in `fbp.test.ts`).
