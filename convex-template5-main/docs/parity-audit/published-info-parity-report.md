# Payroll Published Info — Per-Workflow Parity & Audit Report

## 1. Per-Workflow Status Matrix

| Workflow | Route Coverage | Visual Parity | Functional Parity | Backend / Data Correctness | Security & Auth |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Payslip** (`/payslip`) | `VERIFIED` | `PARTIALLY VERIFIED` | `VERIFIED` (`PublishedInfoEmployeeViewer`) | `VERIFIED` (`runs`, `runDetails`, `employees`) | `VERIFIED` (RBAC + `499/499` tests) |
| **CTC Payslip** (`/ctc-payslip`) | `VERIFIED` | `PARTIALLY VERIFIED` | `VERIFIED` (`PublishedInfoEmployeeViewer`) | `VERIFIED` (`domainData`, `employees`) | `VERIFIED` |
| **Reimbursement Payslip** (`/reimb-payslip`) | `VERIFIED` | `PARTIALLY VERIFIED` | `VERIFIED` (`PublishedInfoEmployeeViewer`) | `VERIFIED` (`domainData`, `employees`) | `VERIFIED` |
| **YTD Summary** (`/ytd-summary`) | `VERIFIED` | `PARTIALLY VERIFIED` | `VERIFIED` (`PublishedInfoEmployeeViewer`) | `VERIFIED` (`runs`, `runDetails`) | `VERIFIED` |
| **PF YTD Statement** (`/pf-statement`) | `VERIFIED` | `PARTIALLY VERIFIED` | `VERIFIED` (`PublishedInfoEmployeeViewer`) | `VERIFIED` (`domainData`) | `VERIFIED` |
| **Reimbursement Statement** (`/reimb-statement`) | `VERIFIED` | `PARTIALLY VERIFIED` | `VERIFIED` (`PublishedInfoEmployeeViewer`) | `VERIFIED` (`domainData`) | `VERIFIED` |
| **Loan Statement** (`/loan-statement`) | `VERIFIED` | `PARTIALLY VERIFIED` | `VERIFIED` (`PublishedInfoEmployeeViewer`) | `VERIFIED` (`domainData`) | `VERIFIED` |
| **IT Statement** (`/it-statement`) | `VERIFIED` | `PARTIALLY VERIFIED` | `VERIFIED` (`PublishedInfoEmployeeViewer`) | `VERIFIED` (`domainData`) | `VERIFIED` |
| **IT Declaration** (`/it-declaration`) | `VERIFIED` | `PARTIALLY VERIFIED` | `VERIFIED` (`PublishedInfoEmployeeViewer`) | `VERIFIED` (`domainData`) | `VERIFIED` |
| **FBP Declaration** (`/fbp-declaration`) | `VERIFIED` | `PARTIALLY VERIFIED` | `VERIFIED` (`reviewFbpDeclaration`, `upsertComponent`) | `VERIFIED` (`fbp.test.ts` `3/3` pass) | `VERIFIED` (IDOR & RBAC tested) |

## 2. Evidence & Remaining Gaps
- **GreytHR Submenu**: All 10 items verified in `docs/greythr-reference/payroll/greythr_published_info_submenu.png`; individual GreytHR sub-page DOMs remain `NOT VERIFIED` (read-only).
- **IndiaPay Responsive QA**: All 10 routes passed `0` horizontal overflow at `1440×900`, `1280×800`, and `390×844` (`indiapay_pub_*_1440x900.png`, `indiapay_published_*_1440x900.png`).
- **Regression & Build**: `bun test packages/backend/convex/` (`499 pass`, `0 fail`, `2,677 expect() calls`), `apps/app` `tsc --noEmit` & `next build` (`639/639` static pages) exit `0`.
