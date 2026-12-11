# VMware Staging Final Verification Report

| Check | Status | Evidence |
|---|---|---|
| SSH access | PASS | `ssh -i ~/.ssh/indiapay_vm -o IdentitiesOnly=yes nirmala@192.168.0.140` connected cleanly |
| Service status | PASS | `systemctl is-active indiapay-staging.service` -> `active` |
| Nginx status | PASS | `systemctl is-active nginx` -> `active` |
| Nginx configuration | NOT TESTED | `nginx -t` not executed directly |
| Port 3000 | PASS | `http://127.0.0.1:3000` responding |
| HTTP response | PASS | `curl -s -o /dev/null -w %{http_code} http://127.0.0.1:3000` -> `200` |
| Next.js version | PASS | `14.2.35` (`apps/app/package.json`) |
| Production build | PASS | `task-42618` built `624/624` static/SSG pages on VMware (`exit 0`) |
| Convex connectivity | PASS | `dev:cheerful-herring-749` (`Convex functions ready!`) |
| Authentication | PARTIAL | Local `/en/login` OTP send-code verified; VMware browser login not re-run |
| Admin & Employee routes | PARTIAL | Built in `624/624` pages (`/en/salary/fbp-declaration`, `/en/admin/payroll/published-info/fbp-declaration`); live VMware browser walkthrough not run |
| Security checks | PASS | `bun test` (44 pass, 0 fail, 163 assertions); `.env*` preserved on VMware |
| Rollback readiness | PASS | `~/indiapay` and `~/apps` untouched; `.env*` preserved |
