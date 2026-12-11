# Payroll — Field & Route Mapping (GreytHR -> IndiaPay)

| GreytHR Category | IndiaPay Route | Convex Backend | Status |
|---|---|---|---|
| Overview | `/en/admin/payroll` | `payroll.ts`, `dashboard.ts` | **MATCH** |
| Information | `/en/admin/payroll/information` | `payrollRevisionsHelper.ts` | **MATCH** |
| Payroll Inputs (Salary, Loans, Revisions, IT, Reimbursements, LOP, Stop, Arrears, Release, F&F, Resettlement) | `/en/admin/payroll/inputs/*`, `/loans`, `/salary-revisions`, `/income-tax`, `/reimbursements`, `/lop-days`, `/stop-salary`, `/arrears`, `/release-salary`, `/final-settlement`, `/resettlement` | `salaries.ts`, `loans.ts`, `payrollRevisionsHelper.ts`, `declarations.ts`, `statutoryTds.ts`, `reimbursements.ts`, `lop.ts`, `payrollInputsBatch2.ts`, `fnfSettlement.ts` | **MATCH** |
| Process | `/en/admin/payroll/process` | `payroll.ts`, `payrollLifecycle.ts` | **MATCH** |
| Verify | `/admin/payroll/verify/*` | `payroll.ts` | **MATCH** |
| Payout & Payslips | `/admin/payroll/payout/payslips` | `payrollPayouts.ts`, `payslipPdfGenerator.ts` | **MATCH** |
| Published Info | `/admin/payroll/published-info/*` | `publishedInfo.ts` | **MATCH** |
