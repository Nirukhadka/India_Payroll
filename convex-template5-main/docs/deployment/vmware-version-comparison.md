# VMware Staging vs Local Development Version Comparison

- **Local Workspace:** `/home/nirma/projects/Indian_payroll_system/convex-template5-main`
- **Local Next.js Version:** `^14.2.35` (`apps/app/package.json`)
- **VMware Staging Host:** `nirmala@192.168.0.140` (`/home/nirmala/indiapay-staging`)
- **Service & Reverse Proxy:** `indiapay-staging.service` (`active`), `nginx` (`active`), `http://127.0.0.1:3000` (`HTTP 200`)
- **Deployment Strategy:** Synchronize `packages/backend` and `apps/app` via `rsync` (preserving `.env*`, `node_modules`, `.next`), rebuild `apps/app`, and restart `indiapay-staging.service`.
