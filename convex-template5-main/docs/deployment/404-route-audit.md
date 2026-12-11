# IndiaPay — 404 Route Audit

| Route | Expected behavior | Actual result | Status |
|---|---|---|---|
| `/en/login` | Public login page (200) | `HTTP/1.1 200 OK` on VMware (`127.0.0.1:3000`) | PASS |
| `/en/contact` | Public contact page (200) | `HTTP/1.1 200 OK` on VMware (`127.0.0.1:3000`) | PASS |
| `/en/admin` | Auth-protected admin dashboard (307/200) | `HTTP/1.1 307 Temporary Redirect` when unauthenticated | PASS |
| `/en/admin/payroll/admin/form16` | Auth-protected Form16 page (307/200) | `HTTP/1.1 307 Temporary Redirect` when unauthenticated | PASS |
| `/en/admin/payroll/published-info/fbp-declaration` | Auth-protected FBP viewer (307/200) | `HTTP/1.1 307 Temporary Redirect` when unauthenticated | PASS |
| `/en/salary/fbp-declaration` | Auth-protected employee FBP page (307/200) | `HTTP/1.1 307 Temporary Redirect` when unauthenticated | PASS |
