# Batch 03 — IndiaPay Parity Comparison (PARTIALLY VERIFIED)

| Area | GreytHR | IndiaPay | Difference / Required Correction |
|---|---|---|---|
| Step 2: Position | 6 Select2 dropdowns + inline `Add/Edit`, `Location` required | 6 organizational dropdowns | Add inline `Add/Edit` quick-create if missing |
| Step 3: Statutory | `PAN`, `Include PF/ESI/LWF`, conditional `PF No`/`ESI No`/`UAN`/`PF Excess` | `PAN`, `Include PF/ESI/LWF`, `PF No`, `UAN`, `PF Excess` | Ensure conditional `ESI Number` field appears when `Include ESI` is checked |
| Step 4: Payment Mode | `Cash`/`Cheque` (none), `Bank Transfer` (Bank/Branch/Acc No), `Demand Draft` (Bank/Branch/DD Payable At) | `Cash`, `Bank Transfer`, `Cheque`, `Demand Draft` | Match conditional `DD Payable At` for Demand Draft |
| Directory Columns | 12-column chooser, 5-category filter, slide-over drawer -> `/nx/employee/info/personal` | Fixed columns + `Account Access` | Add column chooser & 5-category filter |
