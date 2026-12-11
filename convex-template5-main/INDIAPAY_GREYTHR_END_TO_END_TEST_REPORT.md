# IndiaPay vs greytHR — End-to-End Test Report

**Target Application:** IndiaPay (`http://127.0.0.1:3000`)  
**Test Accounts:** `user@indiapaypayroll.com` (Employee), `admin@indiapaypayroll.com` (Admin)  
**Date:** 2026-12-01  

---

## Executive Summary

| Metric | Count |
|---|---|
| Total Workflows | 7 |
| PASS | 0 |
| FAIL | 0 |
| PARTIAL | 1 |
| BLOCKED | 6 |
| NOT TESTED | 0 |

### Primary Blocker
6 of 7 end-to-end workflows are **BLOCKED** because `user@indiapaypayroll.com` has **no linked employee record in Convex** (`ConvexError: No employee record found for email user@indiapaypayroll.com`), preventing Employee ESS from creating leave requests, attendance records, reimbursement claims, or viewing linked profile/payslip/shift data.

---

## Detailed Workflow Results

| Test ID | Workflow | IndiaPay Routes | Test Steps | Expected Result | Actual Result | Backend Evidence | Status |
|---|---|---|---|---|---|---|---|
| **E2E-01** | Employee applies for leave → Admin approves/rejects → Employee sees updated status | `/leave/apply` → `/admin/workflow/leave` → `/leave/balances` | Attempted to submit synthetic leave as `user@indiapaypayroll.com`. | Leave request created as Pending, approved by Admin, updated in ESS. | Blocked at Step 1: `user@indiapaypayroll.com` has no linked employee record. | `ConvexError: No employee record linked to your account` | **BLOCKED** |
| **E2E-02** | Attendance record → Admin reviews → Employee sees updated attendance | `/` → `/admin/attendance` | Navigated to `/admin/attendance` as Admin. | Attendance records load and can be reviewed. | Blocked: `/admin/attendance` returned **HTTP 404 Not Found**, and Employee account is unlinked. | `GET /admin/attendance -> 404` | **BLOCKED** |
| **E2E-03** | Employee submits reimbursement → Admin reviews → Employee sees decision | `/salary/reimbursement` → `/admin/payroll` | Attempted to submit synthetic reimbursement (₹500, "REA Test Travel") as `user@indiapaypayroll.com`. | Claim created as Pending, reviewed by Admin, decision visible in ESS. | Blocked at Step 1: mutation blocked by unlinked employee record. | `ConvexError: No employee record found for email user@indiapaypayroll.com` | **BLOCKED** |
| **E2E-04** | Admin updates employee profile → Employee sees updated details | `/admin/employee/information/profile` → `/my-portal` | Inspected `/admin/employee/information/profile` as Admin and `/my-portal` as Employee. | Admin edits employee field; Employee sees updated detail. | Blocked: Admin profile (`EMP-001`) is read-only (no Edit button), and Employee `/my-portal` shows "Account Not Linked". | `ConvexError: No employee record found for email user@indiapaypayroll.com` | **BLOCKED** |
| **E2E-05** | Test payroll processing → Employee views corresponding test payslip | `/admin/payroll/process` → `/salary` | Inspected `/admin/payroll/process` as Admin and `/salary` as Employee. | Admin processes test payroll; Employee views payslip. | Blocked: `Process Payroll` is disabled until prerequisites/statutory gates complete, and Employee `/salary` shows "No released payroll" (unlinked). | Payroll prerequisites incomplete; unlinked employee | **BLOCKED** |
| **E2E-06** | Admin assigns shift → Employee sees assigned shift | `/admin/attendance` → `/` | Attempted to access Admin attendance/shift management. | Admin assigns shift; Employee sees assigned shift. | Blocked: `/admin/attendance` returned **HTTP 404 Not Found**, and Employee account is unlinked. | `GET /admin/attendance -> 404` | **BLOCKED** |
| **E2E-07** | Admin updates company information → Employee sees updated information | `/admin/system-settings/general/company-info` → `/` | Admin updated `Twitter Handle` to `@IndiaPayTest` and clicked `Save Settings`; reloaded to verify persistence. | Company info persists in Convex and reflects in application. | Admin save and reload persistence **PASSED**; Employee ESS reflection not separately re-verified after save. | `systemSettings` mutation persisted | **PARTIAL** |
