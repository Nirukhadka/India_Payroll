# Functional Test Results

- **Backend Regression (`bun test` across 9 files):** **44 pass, 0 fail** (163 `expect()` calls, 0 skipped).
- **App Typecheck (`apps/app` `bun run typecheck`):** PASS (exit code 0).
- **App Production Build (`apps/app` `bun run build`):** PASS (`624/624` pages).
- **VMware Staging (`nirmala@192.168.0.140`):** `indiapay-staging.service` `active`, `nginx` `active`, `http://127.0.0.1:3000` `200`.
