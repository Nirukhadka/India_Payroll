# VMware Route Smoke Test (Verified via `curl -sI` on `127.0.0.1:3000`)

- **Previous Failure Root Cause:** Test-script quoting issue in PowerShell (`Invoke-WebRequest` / `ScriptBlock` parser error), not an application or route failure.
- **Retest Results (Exit Code `0`):**
  - `/en/login` -> `HTTP/1.1 200 OK`
  - `/en/contact` -> `HTTP/1.1 200 OK`
  - `/en/admin` -> `HTTP/1.1 307 Temporary Redirect` (expected unauthenticated redirect)
  - `/en/admin/payroll/admin/form16` -> `HTTP/1.1 307 Temporary Redirect` (expected unauthenticated redirect)
  - `/en/admin/payroll/published-info/fbp-declaration` -> `HTTP/1.1 307 Temporary Redirect` (expected unauthenticated redirect)
  - `/en/salary/fbp-declaration` -> `HTTP/1.1 307 Temporary Redirect` (expected unauthenticated redirect)
