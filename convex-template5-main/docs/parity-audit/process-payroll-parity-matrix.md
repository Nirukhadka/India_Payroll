# Process Payroll — Parity Matrix

| Feature | IndiaPay | GreytHR Reference | Classification |
| :--- | :--- | :--- | :--- |
| Process Payroll Route (`/admin/payroll/process`) | Implemented | `https://victorchasex.greythr.com/ngapp/payroll/` | `VERIFIED MATCH` |
| Pre-Payroll Checklist | Implemented (`Checklist`, `Completed Tasks (4/5)`) | `Checklist` + `Completed Tasks` | `VERIFIED MATCH` |
| Process Payroll Action & Idempotency | Convex backend (`payroll.ts`) | `Process Payroll` button (read-only) | `VERIFIED` (IndiaPay) / `NOT VERIFIED` (GreytHR execution) |
| Payslip Preview & Download | Implemented (`/admin/payroll/payout/payslips`) | `Preview Payslip` | `PARTIALLY VERIFIED` |
