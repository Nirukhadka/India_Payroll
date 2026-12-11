# Delete Employee — Functional Test Report

## 1. Automated Test Suite
- **Delete Employee Backend Audit (`packages/backend/convex/deleteEmployeeAudit.test.ts`)**: `1 pass`, `0 fail`, `10 expect() calls` — verified unauthenticated rejection, non-admin rejection, cross-workspace rejection, idempotent soft-delete (`isRemoved: true`, `status: "inactive"`, `removedAt`), active list exclusion (`api.employees.list`), attendance history preservation, and `auditLogs` (`"employee.remove"`).
- **Full Repository Suite (`bun test packages/backend/convex/ apps/app/src/`)**: `534 pass`, `0 fail`, `2897 expect() calls` across `82` files (prior to adding `deleteEmployeeAudit.test.ts`).

## 2. Typecheck & Production Build
- **Command**: `bun run typecheck && bun run build` (in `apps/app`)
- **Result**: Exited with code `0` (`636/636` static pages).

## 3. Browser / CDP Verification
- **Authenticated CDP Run**:
  - `Ctrl+K` → `"delete"` → `Quick Actions` (`true`), `Delete Employee` (`true`), `Your Apps > Employee > Main > Delete Employee` (`true`).
  - Clicked `Delete Employee` → navigated to `http://localhost:3000/en/admin/employee/admin-ops/delete-employee`.
  - Employee search accepted `"a"` (`SEARCHED`).
  - Confirmation dialog opened (`CONFIRM_OPENED: true`) and was cancelled without deleting any real employee record.
- **Unauthenticated CDP Run (2026-12-08)**:
  - New Chrome CDP profile redirected `/en/admin` to `http://localhost:3000/login` (auth gate verified).
- **GreytHR CDP Tab (`E6BE6501D8D2FBB13409C794419BECD6`)**:
  - Stuck on `<app><div class="loader-full-width"><img src=".../app-loading.gif">` (`http://localhost:4000/runtime.js`), so GreytHR live DOM/AX tree remains `NOT VERIFIED`.
