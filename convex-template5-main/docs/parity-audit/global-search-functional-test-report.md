# Global Search — Functional Test Report

- **Command Palette (`apps/app/src/app/[locale]/(dashboard)/_components/command-palette.tsx`)**:
  - `Ctrl+K` opens modal, `Escape` closes it, `ArrowDown` / `ArrowUp` cycles `activeIndex` with `bg-primary/10` highlight, `Enter` navigates to `filtered[activeIndex].href`.
  - Typing `"delete"` displays `Quick Actions` → `Delete Employee` (`Your Apps > Employee > Main > Delete Employee`) and navigates to `/en/admin/employee/admin-ops/delete-employee` (`global_search_delete.png`).
- **Delete Employee Backend (`packages/backend/convex/deleteEmployeeAudit.test.ts`)**: `1 pass`, `0 fail`, `10 expect() calls`.
- **Full Backend Suite (`bun test packages/backend/convex/`)**: `499 pass`, `0 fail`, `2,677 expect() calls` across `76` files.
- **TypeScript Check (`apps/app` `bun run typecheck`)**: Exited with code `0`.
