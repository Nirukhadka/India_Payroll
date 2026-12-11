# IndiaPay vs greytHR — Admin Functional Test Report

**Target Application:** IndiaPay (`http://127.0.0.1:3000/admin`)  
**Reference Application:** greytHR (`https://victorchasex.greythr.com/home#/`)  
**Test Account:** `admin@indiapaypayroll.com`  
**Date:** 2026-12-01  

---

## Executive Summary

| Metric | Count |
|---|---|
| Total Tests Executed | 8 |
| PASS | 6 |
| FAIL | 1 |
| PARTIAL | 1 |
| BLOCKED | 0 |
| NOT TESTED | 0 |

### Critical Defects
1. **T4 (`FAIL` — Missing Route):** `/admin/attendance` (linked from Admin Dashboard) returned **HTTP 404 Not Found**.
   - **Severity:** High
   - **Recommended Correction:** Implement `/admin/attendance` or update the Admin Dashboard link to the active attendance route.
2. **T2 (`PARTIAL` — Read-Only Profile & Empty Directory):** `/admin/employee/main/directory` returned `0` employees (`No matching employees found.`), and `/admin/employee/information/profile` rendered `EMP-001` (Arun Kumar) as read-only with no Edit button.

---

## Detailed Test Results

| Test ID | Reference Module | Reference Behaviour | IndiaPay Route | Test Steps | Expected Result | Actual Result | Backend Evidence | Status | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| **T1** | Homepage (`/home#/`) | Welcome (`My Favourites`, `My Tasks`) & Dashboard (10+ dashlets) | `/admin` | Logged in as `admin@indiapaypayroll.com`, inspected Welcome & Dashboard tabs. | Land on `/admin`, render analytics & widgets. | Authenticated and landed on `/admin`. Welcome tab rendered Workforce, Attendance, Approvals, Payroll Cycle, Favourites, Tasks, Recent Activity, System & Compliance. Dashboard tab rendered Analytics Range selector and 10 analytics widgets. | Convex queries hydrated dashboard | **PASS** | `step_6_shot_1_admin_dashboard.png`, `step_8_shot_1_admin_analytics_tab.png` |
| **T2** | Employee Directory & Profile (`/ngapp/employee/main/overview`, `/nx/employee/info`) | Directory & Employee Profile with search and editable sections | `/admin/employee/main/directory`, `/admin/employee/information/profile` | Tested search (`test`), department (`Engineering`), and status (`Active`) filters on Directory; navigated to Profile. | Directory lists employees and filters work; Profile allows viewing/updating fields with persistence. | Directory loaded with 0 employees ("No matching employees found."); filters worked. Profile showed read-only `EMP-001` (Arun Kumar) with 5 tabs and no Edit button. | 0 employees returned in workspace directory | **PARTIAL** | `step_12_shot_1_employee_profile.png` |
| **T3** | Payroll (`/ngapp/payroll/main/overview/`, `/ngapp/payroll/v2/payroll-config/payrollprocess`) | Lock/Unlock toggles, Payroll Process checklist | `/admin/payroll`, `/admin/payroll/process` | Toggled Lock/Unlock, changed month (`Oct'26`) and department (`Engineering`) filters, navigated to `/admin/payroll/process`. | Payroll inputs, status toggles, and run checklist render and respond. | Lock/Unlock toggles and filters worked. `/admin/payroll/process` loaded with `Process Payroll` disabled until prerequisites complete and Mandatory Statutory Verification Gate (EPF/ESI/ECR). | Payroll state persisted | **PASS** | `step_16_shot_1_payroll_toggles.png`, `step_16_shot_2_payroll_process.png` |
| **T4** | Workforce Management / Attendance | Leave & Attendance management | `/admin/attendance` | Navigated to `/admin/attendance` (linked from Dashboard). | Attendance records load. | `/admin/attendance` returned **HTTP 404 Not Found**. | `GET /admin/attendance -> 404` | **FAIL** | `step_18_shot_1_admin_attendance.png` |
| **T5** | Workflow (`/nx/workflow/module/leave`) | Workflow, Modules, Setup | `/admin/workflow/leave-cancel`, `/admin/workflow/leave` | Tested search (`Srishti`), `Eligible for Cancellation (2)` & `Cancelled Records (1)` tabs; navigated to `/admin/workflow/leave` and tested tabs. | Workflow queues, search, and tabs filter and switch cleanly. | `/admin/workflow/leave-cancel` showed 2 eligible records and 1 cancelled record; search and tab switching worked. `/admin/workflow/leave` loaded (HTTP 200) with Review/Monitor & Pending/Completed tabs. | Convex workflow records loaded | **PASS** | `step_38_shot_1_workflow_leave_cancel.png`, `step_43_shot_1_workflow_leave.png` |
| **T6** | Reports (`/ngapp/reports/reports/reports-gallery`) | All Reports / Favorites, PDF/XLS/Doc exports | `/reports` | Inspected categories, searched `Payment Register`, filtered by `Maharashtra`, opened `Payment Register` export modal. | Categories, filters, and export options are accessible. | Loaded 12+ categories. Search & State filter worked. `Payment Register` modal opened with Period, Scope, Department, Format (`XLSX`, `CSV`, `PDF`). | Report metadata loaded | **PASS** | `step_45_shot_1_reports.png`, `step_47_shot_1_report_detail.png` |
| **T7** | System Settings (`/ngapp/settings/general/company-info`) | Company Info, Logo, Signature (`210x70 px`), Save | `/admin/system-settings/general/company-info` | Updated `Twitter Handle` to `@IndiaPayTest`, clicked `Save Settings`, and reloaded page. | Settings save and persist across page reload. | `/admin/system-settings` redirected to `/admin/system-settings/general/company-info`. `Save Settings` succeeded and persisted after reload. | `systemSettings` mutation persisted | **PASS** | `step_51_shot_1_system_settings_saved.png` |
| **T8** | User Administration (`/ngapp/userAdministration/user/roles`) | User Roles, Add Role, Linked Employee | `/admin/user-administration/roles` | Inspected User Roles list, `Add Role` / `Edit Role` / `Delete Role` controls, and `Linked Employee Account` dropdown. | Roles, permissions, and linked employee navigation are accessible. | Loaded `Total Roles: 1` (`QA Test Auditor`) with `Add Role`, `Edit Role`, `Delete Role`, and `Linked Employee Account` navigation. | `userAdministration` roles loaded | **PASS** | `step_55.png` |
