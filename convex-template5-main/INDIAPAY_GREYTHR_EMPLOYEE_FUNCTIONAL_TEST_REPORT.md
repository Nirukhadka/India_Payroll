# IndiaPay vs greytHR — Employee ESS Functional Test Report

**Target Application:** IndiaPay (`http://127.0.0.1:3000`)  
**Reference Application:** greytHR (`https://victorchasex.greythr.com/v3/portal/ess/home`)  
**Test Account:** `user@indiapaypayroll.com`  
**Date:** 2026-12-01  

---

## Executive Summary

| Metric | Count |
|---|---|
| Total Tests Executed | 6 |
| PASS | 1 |
| FAIL | 0 |
| PARTIAL | 5 |
| BLOCKED (Reference Comparison) | 6 (greytHR `/v3/portal/ess/home` stayed on loading screen; Admin account has 0 linked employees) |
| NOT TESTED | 0 |

### Key Findings
- **Critical Backend/Data Blocker:** `user@indiapaypayroll.com` has no linked employee record in Convex (`ConvexError: No employee record found for email user@indiapaypayroll.com`). This blocks `Link My Account`, `/my-portal`, `/leave/apply` submission, and `/salary/reimbursement` submission.
- **Validation & Authorization:** Required-field validation on `/leave/apply` and `/salary/reimbursement` works properly, and Admin route authorization (`/admin`, `/admin/payroll` redirecting Employee to `/`) **PASSES**.
- **Reference Comparison:** greytHR Employee ESS (`/v3/portal/ess/home`) was **BLOCKED** (returned HTTP 200 but remained indefinitely on `"Just a moment, we're getting things ready for you."` with 0 linked employees).

---

## Detailed Test Results

| Test ID | Reference Module | Reference Behaviour | IndiaPay Route | Test Steps | Expected Result | Actual Result | Backend Evidence | Status | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| **ESS-01** | ESS Home | BLOCKED (greytHR ESS did not hydrate) | `/` | Signed in as `user@indiapaypayroll.com` on `/login`; landed on `/`; clicked "Link My Account". | Land on Employee ESS Home with widgets/quick actions and linked profile. | Landed on `/` (Employee ESS Home). Displays "Account Not Linked" banner; clicking "Link My Account" fails. | `ConvexError: No employee record found for email user@indiapaypayroll.com` | **PARTIAL** | `screenshots/step_10.png`, `screenshots/step_12.png` |
| **ESS-02** | My Info & Profile Settings | BLOCKED (greytHR ESS did not hydrate) | `/my-portal`, `/settings` | Navigated to `/my-portal` and `/settings`. | View profile, edit/save settings, verify persistence. | `/my-portal` shows "Account Not Linked". `/settings` loads Username (`user`), Avatar upload, Login History, Active Sessions. | `ConvexError: No employee record found for email user@indiapaypayroll.com` | **PARTIAL** | `screenshots/step_22.png`, `screenshots/step_26.png` |
| **ESS-03** | Leave | BLOCKED (greytHR ESS did not hydrate) | `/leave/apply`, `/leave/balances`, `/leave/calendar`, `/leave/holiday-calendar` | Tested empty submission on `/leave/apply`, then submitted valid synthetic leave ("REA Functional Test Leave"). Checked balances & calendars. | Empty form blocked; valid request persists as Pending. | Empty submission blocked by required-field validation (PASS). Valid submission failed due to unlinked employee record. `/leave/balances`, `/leave/calendar`, `/leave/holiday-calendar` render properly. | `ConvexError: No employee record linked to your account` | **PARTIAL** | `screenshots/step_28.png`, `screenshots/step_30.png` |
| **ESS-04** | Salary & Reimbursement | BLOCKED (greytHR ESS did not hydrate) | `/salary`, `/salary/reimbursement`, `/salary/it-declaration`, `/salary/loans-and-advances`, `/salary/ytd-reports` | Checked Payslips, IT Declaration, Loans, YTD Reports. On `/salary/reimbursement`, tested empty submission, then submitted synthetic claim (₹500, "REA Test Travel"). | Payslips list loads; empty claim blocked; valid claim persists. | `/salary` shows "No released payroll". `/salary/reimbursement` blocked empty submission (PASS), but valid submission did not close modal/persist (unlinked employee). `/salary/it-declaration` (window closed), `/salary/loans-and-advances`, `/salary/ytd-reports` all render. | Backend mutation blocked by unlinked employee | **PARTIAL** | `screenshots/step_32.png`, `screenshots/step_34.png`, `screenshots/step_39.png`, `screenshots/step_41.png` |
| **ESS-05** | Engage, Worklife, Helpdesk, Documents, People, Delegates | Engage (`/ngxa/feeds/all`) has Kudos, Polls, Posts | `/engage`, `/worklife/kudos`, `/worklife/feedback`, `/helpdesk`, `/documents`, `/people`, `/delegates` | Navigated to each route and inspected interactive controls. | Pages load with interactive controls and data. | `/engage`, `/worklife/kudos`, `/worklife/feedback` render with interactive controls/tabs. `/delegates` shows "Select a workspace." `/helpdesk`, `/documents`, `/people` remained in loading/minimal state after navigation. | None | **PARTIAL** | `screenshots/step_43.png` |
| **ESS-06** | Role Authorization | Admin-only routes restricted from ESS | `/admin`, `/admin/payroll` | Directly navigated to `http://127.0.0.1:3000/admin` and `http://127.0.0.1:3000/admin/payroll` while logged in as Employee. | Access rejected / redirected away from admin routes. | Both `/admin` and `/admin/payroll` redirected to `http://127.0.0.1:3000/` (Home). | Server-side `(admin)/layout.tsx` RBAC redirect | **PASS** | — |
