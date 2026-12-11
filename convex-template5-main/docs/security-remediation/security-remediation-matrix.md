# IndiaPay Security Remediation Matrix (IP-01 through IP-11)

| Finding ID | Original Vulnerability | Files Changed / Inspected | Fix / Existing Control | Regression Test | Status |
|---|---|---|---|---|---|
| IP-01 | Unauthenticated echo relay | `packages/backend/convex/http.ts`, `apps/app/src/app/api/` | Verified no `echo` route exists | Manual route inspection | PASS |
| IP-02 | Cross-workspace salary history reads | `packages/backend/convex/salaries.ts` (`listByEmployee`) | Enforced `emp.workspaceId !== args.workspaceId` | `salaries.test.ts` (`IP-02: rejects cross-workspace salary history reads in listByEmployee`) | PASS |
| IP-03 | Upload ownership & auth | `systemSettings.ts`, `employeeDocuments.ts` | Verified `getAuthUserId` + `admin` role checks | `security.test.ts`, `h03StorageOwnershipExtension.test.ts` | PASS |
| IP-04 | HTTP transport security | `deploy/setup.sh`, `self-hosted/` | Not modified in this pass | — | NOT TESTED |
| IP-05 | Revoked session access | `packages/backend/convex/payroll.ts`, `publishedInfo.ts`, `fbp.ts` | Enforced `requireActiveSession(ctx)` | `publishedInfo.test.ts` | PASS |
| IP-06 | Plaintext staging passwords | `packages/backend/.env.staging.secrets.local` | Not modified in this pass | — | NOT TESTED |
| IP-07 | Secret-file permissions | `deploy/setup.sh`, `deploy/generateKeys.mjs` | Not modified in this pass | — | NOT TESTED |
| IP-08 | Unbounded loan preview | `packages/backend/convex/loanEngine.ts` (`calculateEmiAndSchedule`) | Enforced `principalAmount <= 100_000_000`, `tenureMonths <= 360`, `annualInterestRatePercent <= 60` | `loanEngine.test.ts` (4 pass) | PASS |
| IP-09 | Employee identifier reveal auditing | `packages/backend/convex/employees.ts` | Verified `maskAccountNumber` applied | Code inspection | PASS |
| IP-10 | E-signature evidence integrity | `packages/backend/convex/files.ts` | Not modified in this pass | — | NOT TESTED |
| IP-11 | File byte validation | `packages/backend/convex/files.ts` | Not modified in this pass | — | NOT TESTED |
