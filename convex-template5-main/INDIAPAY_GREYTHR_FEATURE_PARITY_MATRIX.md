# IndiaPay vs greytHR — Feature Parity Matrix

**Date:** 2026-12-01  
**Reference:** `victorchasex.greythr.com`  
**Target:** IndiaPay (`http://127.0.0.1:3000`)  

| Module | greytHR Reference Status | IndiaPay Status | Parity Classification | Key Gap / Notes |
|---|---|---|---|---|
| **Admin Homepage & Analytics** | Accessible (`/home#/`) | **PASS** (`/admin`) | **Full Parity** | Welcome & Dashboard tabs with 10 analytics widgets match greytHR structure. |
| **Admin Employee Directory & Profile** | Accessible (`/ngapp/employee/main/overview`, `/nx/employee/info`) | **PARTIAL** (`/admin/employee/main/directory`, `/admin/employee/information/profile`) | **Partial Parity** | Directory had 0 employees; Profile (`EMP-001`) is read-only with no Edit button. |
| **Admin Payroll Overview & Process** | Accessible (`/ngapp/payroll/main/overview/`, `/ngapp/payroll/v2/payroll-config/payrollprocess`) | **PASS** (`/admin/payroll`, `/admin/payroll/process`) | **Full Parity** | Lock/Unlock toggles, filters, and statutory verification gate match greytHR. |
| **Admin Attendance Management** | Not exposed on reference tenant | **FAIL** (`/admin/attendance` -> 404) | **Defect** | Route linked from Dashboard returns HTTP 404. |
| **Admin Workflow Administration** | Accessible (`/nx/workflow/module/leave`, blank body) | **PASS** (`/admin/workflow/leave-cancel`, `/admin/workflow/leave`) | **Exceeds Reference** | IndiaPay renders active queues, search, and tabs cleanly. |
| **Admin Reports & Exports** | Accessible (`/ngapp/reports/reports/reports-gallery`) | **PASS** (`/reports`) | **Full Parity** | 12+ categories, State/Period filters, XLSX/CSV/PDF export modal. |
| **Admin System Settings & Branding** | Accessible (`/ngapp/settings/general/company-info`) | **PASS** (`/admin/system-settings/general/company-info`) | **Full Parity** | Company Info, Logo, Signature, Save & reload persistence verified. |
| **Admin User Administration** | Accessible (`/ngapp/userAdministration/user/roles`) | **PASS** (`/admin/user-administration/roles`) | **Full Parity** | Roles CRUD and Linked Employee navigation verified. |
| **Employee ESS Portal** | **BLOCKED** (`/v3/portal/ess/home` stuck loading; 0 linked employees) | **PARTIAL** (`/`, `/my-portal`, `/leave/*`, `/salary/*`) | **Blocked by Test Data** | UI, validation, and Admin RBAC redirect work; write flows blocked because `user@indiapaypayroll.com` has no linked employee record in Convex. |
