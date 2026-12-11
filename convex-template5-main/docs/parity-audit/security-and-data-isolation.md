# Security & Data Isolation

- **IP-01 (Echo relay):** PASS (no `echo` route in `http.ts` or `apps/app/src/app/api/`).
- **IP-02 (Salary history isolation):** PASS (`salaries.test.ts`).
- **IP-03 (Upload ownership):** PASS (`h03StorageOwnershipExtension.test.ts` / `security.test.ts`).
- **IP-05 (Active session):** PASS (`requireActiveSession` in `payroll.ts`, `publishedInfo.ts`, `fbp.ts`).
- **IP-08 (Loan bounds):** PASS (`loanEngine.test.ts`, 4 pass).
- **IP-09 (Masked identifiers):** PASS (`maskAccountNumber` in `employees.ts`).
- **IP-04, IP-06, IP-07, IP-10, IP-11:** NOT TESTED in this pass.
