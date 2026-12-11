# GreytHR Salary Revision & Processing — Reference Specification

## 1. Add Employee 4-Step Wizard (`VERIFIED` from Reference Screenshots)
- **Step 1 — Basic Information** (`/ngapp/employee/v2/admin/addemployee/v2/admin/addemployee/basic-info`):
  - `Employee Number Series` (`Manual Entry`, `Permanent Employees`, `Temporary Employees`), `Employee No`, `Name`, `Date Of Birth`, `Aadhaar Number`, `Gender` (`Male`, `Female`, `Others`), `Reporting Manager`, `Status` (`Confirmed`, `Consultant`, `Probation`), `Date Of Joining`, `Referred By`, `Allow the employee to fill in their information`, `Probation Period` (`Days`), `Confirmation Date`, `Email`, `Mobile Number`, `Emergency Contact Name`, `Emergency Contact Number`, `Father's name`, `Spouse Name`.
- **Step 2 — Employee Position** (`/categories`): `Division`, `Cost Center`, `Grade`, `Designation`, `Location`, `Department`.
- **Step 3 — Statutory Info** (`/pfesi`): `PAN Number`, `Include PF`, `PF Number`, `UAN Number`, `Include ESI`, `ESI Number`, `Include LWF`, `PF Excess Contribution` (2 radio options).
- **Step 4 — Payment Mode** (`/paymentmode`): `Payment Type` (`Cash`, `Bank Transfer`, `Cheque`, `Demand Draft`).
- **Summary** (`/summary`): `New Employee added successfully!`, `Related Actions: Add Salary`, `Add Another Employee`, `View Profile`, `Close`.

## 2. Salary Revision (`https://victorchasex.greythr.com/ngapp/payroll/payrollinputs/salaryrevision`)
- **Employee Header**: Name, `#empNo`, `Join Date`, `Experience`, `Designation`, `Back` button.
- **Salary Item Table**: `EMPLOYER PF CON`, `FULL BASIC`, `FULL HRA`, `FULL CONVEYANCE`, `FULL SPECIAL ALLOWANCE`, `ANNUAL CTC`, `MONTHLY CTC` (editable), refresh icon.
- **Revision Metadata**: `Effective From` date, `Payout Month` dropdown, `Employee Remarks` ("This will be visible to employee."), `Notes` ("This will not be visible to employee."), `Save` button.
- **Save → Processing Payroll Modal**: Centered modal titled `Processing Payroll` with gear icon and percentage progress bar (`5 %` → completion), then navigates to `/ngapp/payroll/payrollinputs/salary`.

## 3. Final Payroll Input / Salary Screen (`/ngapp/payroll/payrollinputs/salary`)
- **Header**: `Employee Type` (`Current Employees`), employee selector, `Payroll Processed On`, `Preview Payslip`, `Update Salary`, `Process Payroll`.
- **Tree Table**: `Component Group`, `Search by component`, `Expand All`, `NET PAY`, `GROSS`, `TOTAL DEDUCTIONS`, `SALARY MASTER`, `CALCULATION FIELDS` (`CTC ITEMS`, `PF RELATED ITEMS`, `ESI RELATED ITEMS`, `PROF TAX RELATED ITEMS`, etc.).
- **Right Panel**: `Actions` (`History`), `Details` (`Join Date`, `Date Of Birth`, `Location`).
