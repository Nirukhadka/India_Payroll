# IndiaPay — Salary Revision & Processing Parity Report

- **Reference**: `docs/parity-audit/salary-revision-processing-reference.md` (15 GreytHR reference screenshots).
- **IndiaPay Implementation**:
  - Add Employee 4-step wizard: `/en/admin/employee/info/add-employee` (`VERIFIED`).
  - Salary Revisions: `/en/admin/payroll/salary-revisions` & `/en/admin/payroll/inputs/salary` (`VERIFIED`).
  - Convex Backend: `packages/backend/convex/salaryRevisionsAcceptance.test.ts` (`3/3` pass) & `payrollMonthEndRollover.test.ts` (`20/20` pass).
- **Remaining Gaps**:
  - Live side-by-side IndiaPay authenticated browser run for the exact `Processing Payroll` percentage modal animation after clicking `Save` on a newly created test employee (`NOT VERIFIED` in this turn).
