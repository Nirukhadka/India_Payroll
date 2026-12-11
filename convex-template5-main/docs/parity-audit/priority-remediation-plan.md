# Priority Remediation Plan

1. **Payroll Correctness & Financial Risk:**
   - `FBP-WS-01` (High): Resolve workspace context mismatch between `/en/admin/payroll/published-info/fbp-declaration` and `/en/salary/fbp-declaration` so `MEAL_VOUCHER` renders in the employee view, then complete live browser lifecycle.
   - `LIVE-01` (High): Verify Payroll Month vs Active Period consistency in browser.
2. **Security & Data Isolation:**
   - `IP-04`, `IP-06`, `IP-07`, `IP-10`, `IP-11` (High/Medium): Complete direct verification and regression tests.
   - `OTP-INBOX-01` (High): Complete live inbox OTP receipt and code verification.
3. **Visual, Responsive & Accessibility:**
   - `LIVE-03` (Medium): Verify Payroll & Reports mobile nav at `320px`/`390px`.
   - `LIVE-06` (Low): Verify mobile menu `aria-expanded` state.
4. **GreytHR Reference Coverage:**
   - Complete read-only REA walkthrough of remaining GreytHR Admin modules.
