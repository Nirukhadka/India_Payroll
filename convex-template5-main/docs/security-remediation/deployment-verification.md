# Deployment Verification

- **Convex Staging (`dev:cheerful-herring-749`):** Deployed via `npx convex dev --once` (`Convex functions ready!`).
- **Local App Server (`http://localhost:3000`):** Running fresh `apps/app` production build (`task-42560`).
- **Cloudflare Quick Tunnel (`task-42561`):** `https://livestock-try-represents-miscellaneous.trycloudflare.com`.
- **VMware Staging (`192.168.0.140` / `indiapay-staging.service`):** **NOT TESTED** (`ssh -o BatchMode=yes nirmala@192.168.0.140` returned `Permission denied (publickey)`).
