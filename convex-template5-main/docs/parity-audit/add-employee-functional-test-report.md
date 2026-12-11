# Add Employee — Functional Test Report

- **Backend Suite (`packages/backend/convex/employees.test.ts`):** **24 pass, 0 fail, 149 assertions** (`exit 0`).
  - Covers PAN, IFSC, Bank Account, UAN, ESIC, PF Member ID validation & masking, duplicate employee number prevention, workspace isolation, RBAC, `revealSensitiveData`, and audit log redaction.
- **Frontend Typecheck (`apps/app` `bun run typecheck`):** **PASS** (`exit 0`).
- **Production Build (`apps/app` `bun run build`):** **PASS** (`633/633` static pages, `exit 0`).
