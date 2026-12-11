# Report Field Specifications (Phase A2)

## 1. Bank Transfer Statement (Payroll Payout)
- `Group By` (required: `Bank`, `Cost Center`, `Department`, `Designation`, `Division`, `Grade`, `Location`) + multi-select values
- `Payment Options` (`Regular` default, `Both`, `Reimbursement`)
- `Sort Order` (`Bank Account No` default, `Employee No`, `Name`)
- `Employee Type` (`ALL` default, `Current Employees`, `Past Employees`)

## 2. Salary Register (Payroll Payout)
- `From Payroll` (required, e.g., `Dec 2026`..`Apr 2026`), `To Payroll` (optional)
- `Payroll Item` (required dual-listbox, 219 items, `Payroll Group` filter, `Mark Income`, `Mark Deduct`, `Clear All`)
- `All Employees` (default) / `Selected Employees`

## 3. PF - Monthly Statement (PF - Provident Fund)
- `PF Filing Location` (required, `----ALL----`)
- `Employee Category` (required: `Cost Center`, `Department`, `Designation`, `Division`, `Grade`, `Location`)
- `Sort Order` (`Employee No`), `Include employees who have left the organization` (checkbox)

## 4. Leave Balance As On A Day (Leave)
- `Date:` (required), `Employee Type` (`ALL` default, `Current Employees`, `Past Employees`, `Selected Employees`), `Sort Order` (`Employee No` default, `Name`)
