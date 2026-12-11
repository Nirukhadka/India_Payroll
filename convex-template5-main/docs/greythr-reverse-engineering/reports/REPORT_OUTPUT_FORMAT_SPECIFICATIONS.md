# Report Output Format Specifications (Phase A2)

| Report | Category | Output Formats | Default Format | Notes |
|---|---|---|---|---|
| Bank Transfer Statement | Payroll Payout | `HTML`, `PDF`, `Excel (.xls)` | `Excel (.xls)` | 5 bank/IFSC/DOB column toggles |
| Salary Register | Payroll Payout | `Excels (.xlsx)` | `Excels (.xlsx)` | No HTML or PDF option |
| PF - Monthly Statement | PF - Provident Fund | `HTML` (rendered; `/options/data` 503) | `HTML` | PF Admin/EDLI % options |
| Leave Balance As On A Day | Leave | `HTML`, `PDF`, `Excels (.xlsx)`, `Excel (.xls)` | `Excels (.xlsx)` | `Display Category`, `Ignore Leave Year-end Transactions` |

| Payment Register | Payroll Payout | `HTML`, `PDF`, `Excel (.xls)` | `PDF` | HTML preview verified: `FORM II SEE RULE 27(1)`, `SrNo.`, `Code`, `Associate Name`, `Allowance (Rate/Earned/Arrears)`, `Deduction (DedAmt)`, `Net Pay`, `Signature/PayMode`, group & grand totals + gender headcount |
| Salary Statement - Monthly | Payroll Payout | `HTML`, `PDF`, `Excel (.xls)` | `PDF` | `Records Per Page`, 9 statutory/bank checkboxes |
| Payroll Reconciliation | Payroll Control | `PDF`, `HTML`, `Excels (.xlsx)` | `Excels (.xlsx)` | `Do not show total` checkbox |

### Salary Statement - Monthly HTML Preview (VERIFIED)
- **Header:** Company name & address, `Salary Statement for the month Dec 2026`, `Page 1 of 1`
- **Columns:** `Sl No` | `Emp Id` | `Name` | `Bank Account No` | `<selected Compensation Items...>`
- **Grouping & Summary:** Flat tabular list with `TOTAL` row + `Grand Total :` row.

### Payroll Reconciliation HTML Preview (VERIFIED)
- **Header:** Company name & address, `Payroll Reconciliation Report for Dec 2026 (Nov 2026 - Dec 2026)`, `Created on: ...`, `Page 1 of 1`
- **Grouping & Columns:** Crosstab matrix grouped by `Group By` (`Location` -> `Bangalore`), sub-columns `Nov 2026` / `Dec 2026`, `Head Count` row, selected payroll item rows + `Total` row, plus side-by-side `Total Dec 2026` / `Total Nov 2026` summary table.

### PF - ECR Format (PF - Provident Fund) — VERIFIED Config & Options
- **Main Fields:** `Type` (`Regular` default, `New Joinees - With UAN`, `New Joinees - Without UAN`, `Exit Employees`, `Arrears`, `IW-1 Monthly Return`), `Sort Order` (`UAN` default, `Employee No`, `Name`, `UAN`). Actions: `Generate ECR File`, `Generate`, `Options`, `Cancel`.
- **Options:** `Show Employee No in Remarks`, `Show Employee Personal Email Address`, `Wages Item` (`GROSS`), `Monthly Pay Component for IW` (`GROSS`), `Use Wages Item In PF ECR Text File`, `Report Output Type` (`HTML`, `PDF`, `Excel (.xls)`, default `Excel (.xls)`).

### ESI - Monthly Statement (ESI) — VERIFIED Config, Options & HTML Preview
- **Main Fields:** `Employee Category` (`Location`, `Grade`, `Division`, `Designation`, `Department`, `Cost Center`), `Sort Order` (`Employee No` default, `ESI`, `Name`), `Include employees who have left the organization`.
- **Options:** `Show Consolidated Employer's Contribution`, `Show Zero ESI Employees`, `Report Output Type` (`HTML`, `PDF`, `Excel (.xls)`, default `PDF`).
- **HTML Preview Columns:** `SI No`, `Employee No`, `Insurance No`, `Name Of Insured Person`, `Joining Date`, `Leaving Date`, `Days Worked`, `ESI Gross`, `Employee's Contribution`, `Employer's Contribution`, `Total` + `Total`, `Grand Total`, `As per the ESI Portal`.

### Profession Tax Monthly Statement (Any State) (PT) — VERIFIED Config, Options & HTML Preview
- **Main Fields:** `Select Location` (required, 44 state/PT slab choices), `Include employees who have left the organization`.
- **Options:** `Group By` (`Division` default), `Don't show Employees with Zero PT`, `Sort order` (`Default` default), `Report Output Type` (`HTML`, `PDF`, `Excel (.xls)`, default `PDF`).
- **HTML Preview Columns:** `Sr. No.`, `Employee No`, `Name`, `Prof Tax Basic`, `Amount` + `Summary` (`Rate`, `No of employees`, `Amount`, `Total`) + `PREPARED BY` / `CHECKED BY`.

### PF - Combined Challan Report (PF - Provident Fund) — PARTIALLY VERIFIED
- **Main Fields:** `Include Past Employees` (checkbox).
- **Options:** `PF Admin Percentage` (`1.10`), `Percentage of EDLI` (`0.50`), `EDLI Admin Percentage` (`0.005`), `ESI Bank Name` (`STATE BANK OF INDIA`), `Report Output Type` (`HTML`, `PDF`, `Excel (.xls)`, default `PDF`).
- **HTML Preview:** `COMBINED CHALLAN OF A/C.NO.1, 2, 10, 21 & 22` (note: middle table threw BIRT PostgreSQL syntax error on GreytHR).

### PF - Summary Report (PF - Provident Fund) — VERIFIED HTML Preview
- **Main Fields:** `PF Filing Location` (`----ALL----`), `Group Order`, `Include employees who have left the organization`.
- **Options:** `PF Admin Percentage` (`1.10`), `Percentage of EDLI` (`0.50`), `EDLI Admin Percentage` (`0.005`), `Report Output Type` (`HTML`, `PDF`, `Excel (.xls)`, default `PDF`).
- **HTML Preview:** `PF Summary Report For Dec 2026`, grouped by `Location`, 10 PF/FPF/EPF/EPS/VPF columns + `No. of Contributors` table.

### ESI - Challan Report (ESI) — VERIFIED HTML Preview
- **Main Fields:** `ESI Challan Date`, `Transition` (Category Type + values), `Show Triplicate Report`.
- **Options:** `ESI Bank Name` (`STATE BANK OF INDIA`), `Report Output Type` (`HTML`, `PDF`, `Excel (.xls)`, default `PDF`).
- **HTML Preview:** Side-by-side `ORIGINAL E.S.I.C.` & `DUPLICATE E.S.I.C.` challan slips + `No of Employees`, `Total Wages Rs.`, `Employees' Contribution Rs.`, `Employers' Contribution Rs.`, `Total Rs.`.
