# Payroll Payout — Functional Test Report

- **Backend Regression (`bun test packages/backend/convex/`)**: `499 pass`, `0 fail`, `2,677 expect() calls` across `76` files.
- **TypeScript & Production Build (`apps/app`)**: `tsc --noEmit` & `next build` (`639/639` static pages) exited with code `0`.
- **Authenticated CDP QA**: `/en/admin/payroll/payout/bank-transfer` and `/en/admin/payroll/payout/payslips` loaded without `/login` redirect and with `0` horizontal overflow at `1440×900`, `1280×800`, and `390×844`.
