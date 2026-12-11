# Payroll Inputs > Salary Revisions Comparison — GreytHR vs IndiaPay

- **GreytHR Reference:** `https://victorchasex.greythr.com/ngapp/payroll/payrollinputs/approve-salary-revision` (`final_step_94.png`, 1440×900)
  - Breadcrumbs: `Home > Payroll > Salary Revisions`
  - Filters: `Status: PENDING`, `Employee: All`
  - Table (11 columns): `checkbox`, `#`, `Employee Number`, `Employee Name`, `Revised Date`, `Effective Date`, `Arrear Effective date`, `Payout Date`, `Revised Salary`, `%`, `Status`
  - Actions: `Approve`, `Reject`, pagination (`Total Items: 0`)
- **IndiaPay Target:** `/en/admin/payroll/salary-revisions` (`final_step_184.png`)
  - **HTTP & Runtime:** `200`, `0` console errors, `0` HTTP 4xx/5xx responses.
  - **Responsive (`1440×900`, `1280×800`, `390×844`, `320×700`):** **PASS** (zero page-level horizontal overflow, zero header/control overlap, internal table scroll on mobile).
  - **Controls & Columns:** `Status:` (`PENDING`, `APPROVED`, `REJECTED`), `Employee:` (`All` + workspace employees), `Approve` & `Reject` bulk action buttons, `Total Items` / `Selected Items` summary, pagination (`First Page`, `Previous Page`, `Page 1 of 1`, `Next Page`, `Last Page`), and all 11 columns (`Checkbox`, `#`, `Employee Number`, `Employee Name`, `Revised Date`, `Effective Date`, `Arrear Effective Date`, `Payout Date`, `Revised Salary`, `%`, `Status`).
- **Overall Status:** **PASS** (1:1 GreytHR 11-column, filter, bulk action, pagination, and responsive parity verified).

## Backend Functional Acceptance Audit (`salaryRevisionsAcceptance.test.ts` + `p2Batch1MakerChecker.test.ts` + `payrollRolloverBusinessAcceptance.test.ts`: 11 pass, 0 fail, 132 assertions; `apps/app` typecheck: exit 0)

| # | Check | Status | Evidence / Notes |
|---|-------|--------|------------------|
| 1 | Load pending salary revisions from backend | **PASS** | `listSalaryRevisions` returns `pending_approval` records (`salaryRevisionsAcceptance.test.ts`). |
| 2 | Filter by Pending, Approved, Rejected | **PASS** | UI `Status:` selector (`PENDING`, `APPROVED`, `REJECTED`) filters `listSalaryRevisions` results. |
| 3 | Filter by All Employees & individual employees | **PASS** | `listSalaryRevisions({ workspaceId, employeeId })` filters by employee (`salaryRevisionsAcceptance.test.ts`). |
| 4 | Pagination, row selection, select-all | **PASS** | Verified in browser (`1440×900`–`320×700`); `Total Items` / `Selected Items` and 4 pagination buttons present. |
| 5 | Approve pending revision & verify persistence | **PASS** | `approveSalaryRevision` patches `status: "approved"` and inserts `salaries` record (`salaryRevisionsAcceptance.test.ts`). |
| 6 | Reject pending revision with mandatory reason | **PASS** | `rejectSalaryRevision` mutation persists `status: "rejected"`, `rejectionReason`, `rejectedById`, `rejectedAt` (`salaryRevisionsAcceptance.test.ts`); wired to UI Reject button. |
| 7 | Confirm rejection without reason is blocked | **PASS** | `rejectSalaryRevision` throws `Rejection reason is required` on empty/whitespace reason (`salaryRevisionsAcceptance.test.ts`); UI blocks empty prompt. |
| 8 | Bulk approval and rejection | **PASS** | UI `Approve` & `Reject` buttons iterate `selectedIds` calling `approveSalaryRevision` / `rejectSalaryRevision`; bulk rejection tested (`salaryRevisionsAcceptance.test.ts`). |
| 9 | Confirm already approved/rejected cannot be re-processed | **PASS** | `approveSalaryRevision` & `rejectSalaryRevision` throw `Cannot approve/reject revision with status ...` (`salaryRevisionsAcceptance.test.ts`). |
| 10 | Effective date, arrear effective date, payout date, revised salary, % | **PASS** | `effectiveDate`, `arrearEffectiveDate`, `payoutDate`, `revisedGrossSalary`, `previousGrossSalary` persisted (`schema.ts`, `salaryRevisionsAcceptance.test.ts`). |
| 11 | Admin authorization & cross-workspace isolation | **PASS** | `requireRole(..., ["admin"])`, `requireActiveSession`, & workspace check block non-admin and cross-workspace access (`salaryRevisionsAcceptance.test.ts`). |
| 12 | Approver/rejector identity, timestamps, audit events | **PASS** | `approvedById`/`approvedAt`, `rejectedById`/`rejectedAt`, `salary_revision.create`, `salary_revision.approve`, `salary_revision.reject` audit logs verified. |
| 13 | Approved revisions affect salary per effective-date; pending/rejected do not | **PASS** | Approved revision inserts `salaries` with `effectiveDate`; pending/rejected revisions create no `salaries` record (`salaryRevisionsAcceptance.test.ts`). |
| 14 | Invalid dates, duplicate/overlapping revisions, invalid salary values | **PASS** | `isValidIsoDate`, `arrearEffectiveDate <= effectiveDate <= payoutDate`, duplicate, overlapping, and reconciliation checks verified (`salaryRevisionsAcceptance.test.ts`). |
