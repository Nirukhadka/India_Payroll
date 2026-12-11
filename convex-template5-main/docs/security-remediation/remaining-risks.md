# Remaining Risks & Open Items

1. **IP-04, IP-06, IP-07, IP-10, IP-11:** Not tested/modified in this pass.
2. **Email OTP Inbox Receipt:** `POST /api/auth` (`{"started":true}`) and OTP UI transition are verified; actual inbox receipt and OTP code submission were not completed in the browser.
3. **FBP Employee-Admin Workspace Sync:** Admin `Save Component` (`MEAL_VOUCHER`) succeeded on `/en/admin/payroll/published-info/fbp-declaration`, but `/en/salary/fbp-declaration` showed `"No active FBP components configured for this workspace."` (workspace context mismatch).
4. **VMware Staging (`192.168.0.140`):** Sync/rebuild of `indiapay-staging.service` pending.
