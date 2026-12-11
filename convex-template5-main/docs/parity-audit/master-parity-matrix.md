# Master Parity Matrix — GreytHR vs IndiaPay

| Module / Route | Visual Parity | Functional Parity | Evidence |
|---|---|---|---|
| Reports Gallery (`/reports/reports-gallery`) | PARTIAL | PASS | GreytHR REA 1440×900 (`final_step_6.png`, 27 categories); IndiaPay `reportsSprint1.test.ts` |
| Published Info — Payslip, CTC, Reimb, YTD, PF, Loan, IT Statement, IT Decl | PARTIAL | PASS | `publishedInfo.test.ts` (5 pass), `declarations.test.ts` (6 pass) |
| Published Info — FBP Declaration (`/published-info/fbp-declaration`, `/salary/fbp-declaration`) | PARTIAL | PARTIAL | `fbp.test.ts` (3 pass); Admin `Save Component` PASS; Employee `/salary/fbp-declaration` workspace sync pending |
| Payroll Inputs / Process / Verify / Payout / Admin / Setup | NOT TESTED | PASS (Backend) | Built in `624/624` pages; `LIVE-02` Form16 href & `LIVE-05` Active Period label fixed |
| Workforce Management (11 routes) | NOT TESTED | NOT TESTED | All 11 routes present in `apps/app` |
