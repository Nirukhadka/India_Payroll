# Process Payroll — GreytHR Reference

- **Inspected URL**: `https://victorchasex.greythr.com/ngapp/payroll/`
- **Entry Point**: `My Favourites` → `Process Payroll` on `https://victorchasex.greythr.com/home#/`
- **Screenshot**: `docs/greythr-reference/employee-payroll/greythr_process_payroll.png`
- **Observed DOM**:
  - Checklist card: `"All done! You are now ready to process the payroll."`
  - `Completed Tasks` section (`"(Feeling empty. Tick off some items & make my day...)"`)
  - Action buttons: `Reset`, `Process Payroll`, `Cancel`
- **Read-Only Constraint**: `Process Payroll` button was NOT clicked on GreytHR to avoid mutating production payroll.
