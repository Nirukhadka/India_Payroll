# Batch 02 — IndiaPay vs GreytHR Field Parity

| Step / Area | GreytHR | IndiaPay | Parity Status |
|---|---|---|---|
| Employee Directory | 6 columns (`Employee Details`, `Contact` w/ reveal, `Department`, `Designation`, `Employment Status`, `Employment Type`), export, column picker | `Employee Details`, `Employee ID`, `Contact`, `Department`, `Designation`, `Location`, `Date Of Joining`, `Status`, `Account Access` | `PARTIALLY VERIFIED` |
| Step 1: Basic Info | 19 fields including `Employee Number Series` + `Reporting Manager` | 19 fields + `Reporting Manager` autocomplete (`Name [EMP-NO]` + X clear) | `PARTIALLY VERIFIED` |
| Step 2: Employee Position | 6 Select2 dropdowns + inline `Add/Edit` (`Location` required) | 6 organizational setup dropdowns | `PARTIALLY VERIFIED` |
| Step 3: Statutory Info | `PAN`, `Include PF/ESI/LWF`, conditional `PF No`/`ESI No`/`UAN`/`PF Excess` | `PAN`, `Include PF/ESI/LWF`, `PF No`, `UAN`, `PF Excess` | `PARTIALLY VERIFIED` |
| Step 4: Payment Mode | `Cash`/`Cheque` (no extra), `Bank Transfer` (Bank/Branch/Acc No), `Demand Draft` (Bank/Branch/DD Payable At) | `Cash`, `Bank Transfer`, `Cheque`, `Demand Draft` | `PARTIALLY VERIFIED` |
