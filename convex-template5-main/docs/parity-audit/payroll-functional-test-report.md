# Payroll — Functional Test Report

- **Full Automated Suite (`bun test packages/backend/convex/ apps/app/src/`):** **534 pass, 0 fail, 2,897 assertions** across 82 files (`exit 0`).
  - Covers `statutoryTds.test.ts` (21/21), `declarations.test.ts` (6/6), `salaryRevisionsAcceptance.test.ts` (3/3), `reimbursementsAcceptance.test.ts` (2/2), `lopDaysAcceptance.test.ts` (1/1), `stopSalaryAcceptance.test.ts` (1/1), `arrearsAcceptance.test.ts` (1/1), `releaseSalaryAcceptance.test.ts` (1/1), `fnfSettlement.test.ts` (3/3), `resettlementAcceptance.test.ts` (1/1), `payrollLifecycle.test.ts` (2/2), `payrollRolloverBusinessAcceptance.test.ts` (6/6), `p2Batch1MakerChecker.test.ts` (2/2), `batch4VerifyReconciliation.test.ts` (1/1), `payslip-pdf.test.ts` (13/13).
- **Frontend Typecheck (`apps/app` `bun run typecheck`):** **PASS** (`exit 0`).
- **Production Build (`apps/app` `bun run build`):** **PASS** (`633/633` static pages, `exit 0`).
