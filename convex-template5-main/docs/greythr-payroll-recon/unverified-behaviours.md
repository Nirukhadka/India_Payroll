# Unverified Behaviours (Strict Read-Only GreytHR Policy)

1. **Form 138 / Form 24Q (`/ngapp/payroll/admin/form24q`)**: Rendered a blank white page in GreytHR (`Uncaught SyntaxError` / `SystemJS Error#8`), so its UI and controls are **NOT TESTED**.
2. **Mutating Actions Across All 47 Pages**: Deliberately not clicked in official GreytHR (`Process Payroll`, `Approve`, `Reject`, `Save`, `Delete`, `Generate JV`, `Create Bank Transfer`, `Send EMail`, `Lock All`, `Release`, `Submit`).
