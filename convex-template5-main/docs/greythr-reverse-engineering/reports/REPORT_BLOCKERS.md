# Report Blockers (Phase A2)

- `PF - Monthly Statement` Options: `GET /v2/reports/pfStatement/options/data` returned `HTTP 503`, leaving a `Loading...` overlay over Options dropdowns.
- Remaining 177 of 181 reports: `NOT INSPECTED` (4 representative reports inspected across configuration & options screens).

- **Payment Register PDF/Excel Retrieval (`PARTIALLY VERIFIED`):** `Payment Register.pdf` and `Payment Register.xls` triggered download events via `gt-attachment-gcp.s3.ap-south-1.amazonaws.com` (`HTTP 200`), but `gt-attachment-gcp.s3.ap-south-1.amazonaws.com` is blocked by the browser sandbox (`download.path() = null`), so local file inspection is blocked.
