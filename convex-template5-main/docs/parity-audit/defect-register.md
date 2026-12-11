# Defect Register

| Defect ID | Module / Route | Status | Notes |
|---|---|---|---|
| LIVE-02 | `payroll-header.tsx` (`Form16` link) | FIXED (Code) | Updated `href` to `/admin/payroll/admin/form16` |
| LIVE-04 | `contact/page.tsx` (`Inquiry Category`) | FIXED (Code) | Associated `<label htmlFor="inquiry-category">` with `<select>` |
| LIVE-05 | `payroll/process/page.tsx` (`Active Period`) | FIXED (Code) | Replaced `<span>` with `<label htmlFor="active-period-select">` |
| FBP-WS-01 | `/en/salary/fbp-declaration` | OPEN | Admin `Save Component` succeeds, but Employee view shows empty state |
| OTP-INBOX-01 | `/en/login` | OPEN | `POST /api/auth` succeeds (`{"started":true}`); inbox receipt not yet verified |
