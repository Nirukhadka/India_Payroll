# Batch 01 — Employee Invitation & Account Activation Workflow

- **GreytHR Reference:** `BLOCKED` (CDP target `228878A914462F302FEF36BF4A6CEF84` unresponsive).
- **IndiaPay Implementation:** `PARTIALLY VERIFIED`
  - **Admin UI:** `apps/app/src/app/[locale]/(admin)/admin/employee/admin-ops/invite-employees/page.tsx` (search, `NOT_YET_SENT` filter, multi-select, `Email Password` / `SMS Password`, `Confirm`, `Resend Invitation`, `Suspend`, `Reactivate`).
  - **Backend (`packages/backend/convex/employeeInvitations.ts`):** `sendEmployeeInvitations`, `resendInvitation`, `suspendAccess`, `reactivateAccess`, `activateInvitation`, `resolveEmployeeLoginEmail` (deployed to Convex).
  - **Activation Route:** `apps/app/src/app/[locale]/invite/[token]/page.tsx`.
  - **Employee ID Login:** `apps/app/src/components/employee-id-signin.tsx` wired into `/login`.
  - **Blocker:** `RESEND_API_KEY` is not set in Convex env (`SITE_URL=http://localhost:3000`), so live email delivery is `BLOCKED`.
