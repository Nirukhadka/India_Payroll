# Payroll Payout — GreytHR Reference

- **CDP Session**: `http://127.0.0.1:9222` (tab `E6BE6501D8D2FBB13409C794419BECD6`)
- **Discovery Method**: `DOM.focus` + `Enter` on `Payout` (`role: "button"`) → `Accessibility.getFullAXTree`
- **Screenshot**: `docs/greythr-reference/payroll/greythr_payout_ax_menu.png`
- **Discovered Payout Submenu Items (`VERIFIED`)**:
  1. `Accounts JV` (`link`) → IndiaPay `/en/admin/payroll/payout/accounts-jv`
  2. `Bank Transfer` (`link`) → IndiaPay `/en/admin/payroll/payout/bank-transfer`
  3. `PayNow Bank Transfer` (`link`) → IndiaPay `/en/admin/payroll/payout/paynow`
  4. `Cheque / Cash Statement` (`link`) → IndiaPay `/en/admin/payroll/payout/cash-statement`
  5. `Payslips` (`link`) → IndiaPay `/en/admin/payroll/payout/payslips`
  6. `Hold Salary Payout` (`link`) → IndiaPay `/en/admin/payroll/payout/hold-salary`
- **Sub-page Live DOM**: `NOT VERIFIED` (individual Payout sub-pages not navigated in this step).
