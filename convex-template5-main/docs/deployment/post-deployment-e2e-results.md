# Post-Deployment E2E Results (VMware Staging)

- **Environment:** `nirmala@192.168.0.140` (`~/indiapay-staging`, `indiapay-staging.service` `active`, Next.js `14.2.35`, `624/624` pages).
- **Backend Regression (`bun test` across 9 files):** **44 pass, 0 fail** (163 `expect()` calls).
- **Service Logs (`journalctl -u indiapay-staging.service`):** `Ready in 1065ms`, zero runtime errors.
- **Open Functional Items:** FBP employee-admin workspace sync (`FBP-WS-01`), live Email OTP inbox verification (`OTP-INBOX-01`), and `IP-04/06/07/10/11` verification.
