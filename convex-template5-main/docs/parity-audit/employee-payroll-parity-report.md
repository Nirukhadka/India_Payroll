# IndiaPay — GreytHR Employee & Payroll Parity Report

## 1. GreytHR Reference Behaviour
- **CDP Connection**: Restored on `http://127.0.0.1:9222` (`Chrome/158.0.8127.108`, tab `E6BE6501D8D2FBB13409C794419BECD6`).
- **GreytHR Admin (`https://victorchasex.greythr.com/home#/`)**: Rendered live (`Dashboard`, `My Favourites: Add Employee, Process Payroll, Update Payroll Data, Salary statement for a month`, `Search Anything Ctrl + K` trigger). Evidence saved in `docs/greythr-reference/employee-payroll/`.
- **GreytHR Global Search Modal & Delete Employee Live DOM**: `NOT VERIFIED` (clicking the outer `Search Anything Ctrl + K` `DIV` did not expose an active `<input>` in the light/shadow DOM).
- **Visual Reference**: User-supplied composite screenshot (`media_1796704784374_3d4165a0.jpg`).
  - 4-step Add Employee wizard (Basic Information, Employee Position, Statutory Information, Payment Mode) + Confirmation screen (`View Profile`, `Add Salary`, etc.).
  - Salary / Salary Revision screen (Employer PF Contribution, Basic, HRA, Conveyance, Special Allowance, Annual/Monthly CTC, Effective Date, Payout Month, Employee Remarks, Internal Notes).
  - Process Payroll & Preview Payslip screens.
  - Global Search (`Ctrl+K`) → `Quick Actions` → `Delete Employee` (`Your Apps > Employee > Main > Delete Employee`) → Delete Employee page.

## 2. IndiaPay Implementation
- **Global Search (`Ctrl+K` / `Search Anything`)**: Implemented in `apps/app/src/app/[locale]/(dashboard)/_components/command-palette.tsx` and triggered from `apps/app/src/app/[locale]/(admin)/admin/admin-topbar.tsx`. Searching `"delete"` displays `Quick Actions` → `Delete Employee` with path `Your Apps > Employee > Main > Delete Employee` and navigates to `/en/admin/employee/admin-ops/delete-employee`.
- **Delete Employee**: Implemented in `apps/app/src/app/[locale]/(admin)/admin/employee/admin-ops/delete-employee/page.tsx` wired to `api.employees.list` and `api.employees.remove`.
- **Backend (`packages/backend/convex/employees.ts`)**: `api.employees.remove` enforces authentication, admin RBAC (`requireRole`), workspace isolation, idempotent soft-delete (`isRemoved: true`, `status: "inactive"`, `removedAt`), preservation of historical payroll/attendance records, and `auditLogs` (`"employee.remove"`).

## 3. Screenshot Comparison
- **IndiaPay Global Search (`global_search_delete.png`)**: Matches `Quick Actions` → `Delete Employee` → `Your Apps > Employee > Main > Delete Employee`.
- **IndiaPay Delete Employee (`delete_employee_page.png`, `delete_employee_confirm.png`)**: Matches search, selection, and confirmation dialog with safe cancellation.
- **GreytHR Live Screenshots**: `NOT VERIFIED` via live CDP due to GreytHR Admin loader stall.

## 4. Functional Comparison
- **Global Search → Delete Employee**: `VERIFIED MATCH` (authenticated CDP run).
- **Delete Employee Search & Confirmation**: `VERIFIED MATCH` (authenticated CDP run).
- **Add Employee 4-Step Wizard, Salary Revision, Process Payroll**: Implemented in `apps/app` and `packages/backend/convex/`; live GreytHR side-by-side DOM parity `NOT VERIFIED` in this session.

## 5. Backend Comparison
- **Convex Backend**: `499 pass`, `0 fail`, `2,677 expect() calls` across `76` files (`bun test packages/backend/convex/`), including `packages/backend/convex/deleteEmployeeAudit.test.ts` (`1 pass`, `0 fail`, `10 expect() calls`).

## 6. Missing Functionality & Remaining Limitations
- Live GreytHR Admin DOM/accessibility tree extraction could not be completed because `victorchasex.greythr.com/v3/portal/admin/home` was stuck on its `<app>` loading spinner.
- The new Chrome CDP profile was unauthenticated on `http://localhost:3000/en/admin` (redirected to `/login`), so authenticated UI screenshots were taken from the prior authenticated CDP session.

## 7. Failed Tests & Fixed Issues
- **Fixed**: `deleteEmployeeAudit.test.ts` initially failed under `bun test` due to missing `import.meta.glob` fallback and inserting into `"memberships"` instead of `"members"`. Fixed to match `multiWorkspaceRbac.test.ts` conventions; now passes `1/1`.

## 8. Final Verified Parity Percentage
- **Internally Verified (IndiaPay)**: `499/499` backend tests (`2,677` assertions across `76` files, including `deleteEmployeeAudit.test.ts`), `636/636` static pages built, authenticated CDP Global Search (`Ctrl+K` → `Quick Actions` → `Delete Employee` → `Your Apps > Employee > Main > Delete Employee`) + Delete Employee page & confirmation dialog verified.
- **GreytHR Reference Verified**: `https://victorchasex.greythr.com/home#/` live Admin dashboard & `Search Anything Ctrl + K` trigger verified via CDP (`127.0.0.1:9222`).
- **Not Verified**: Live GreytHR Global Search modal inner DOM, Delete Employee live page, and side-by-side live GreytHR Add Employee / Payroll DOM comparisons.
