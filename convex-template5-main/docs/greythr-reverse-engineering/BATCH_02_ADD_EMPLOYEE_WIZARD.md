# Batch 02 — GreytHR Add Employee Wizard (VERIFIED All 4 Steps)

- **Status:** `VERIFIED` (Read-only inspection via `c2143df3-2392-4146-aa32-0d35a988ad97` & `06e088d6-0800-464a-a345-e2a9c0bc860c`; Submit was NOT clicked, Cancel exited cleanly).

## Step 1: Basic Information (`/basic-info`)
19 fields: `Employee Number Series` (+ `Manage Employee Number Series`), `Employee No`, `Name`, `Date Of Birth`, `Aadhaar Number`, `Gender` (`Male`/`Female`/`Others`), `Reporting Manager`, `Status`, `Date Of Joining`, `Referred By`, `Allow the employee to fill in their information` (+ `Employee Onboarding Policy`), `Probation Period` (`Days`), `Confirmation Date`, `Email`, `Mobile Number`, `Emergency Contact Name`, `Emergency Contact Number`, `Father's name`, `Spouse Name`.
Footer: `Previous` (disabled), `Next`, `Cancel`.

## Step 2: Employee Position (`/categories`)
6 Select2 searchable dropdowns paired with inline `Add / Edit` (`icon-edit`) buttons:
1. `Division` (`ttype_3`)
2. `Cost Center` (`ttype_5`)
3. `Grade` (`ttype_4`)
4. `Designation` (`ttype_6`)
5. `Location` (`ttype_1`, **Required**)
6. `Department` (`ttype_2`)
Footer: `Previous`, `Next`, `Cancel`.

## Step 3: Statutory Info (`/pfesi`)
1. `PAN Number` (`panNo`)
2. `Include PF` (checkbox, checked by default)
3. `Include ESI` (checkbox, unchecked by default)
4. `Include LWF` (checkbox, unchecked by default)
5. `PF Number` (`pfNumber`, visible when `Include PF` checked, mask `AA/AAA/9999999/99*/9999999`)
6. `ESI Number` (`esiNumber`, visible when `Include ESI` checked)
7. `UAN Number` (`uan`, visible when `Include PF` checked, 12 digits)
8. `PF Excess Contribution` (2 radios: within ceiling Max Rs.3000 / over and above wage ceiling)
Footer: `Previous`, `Next`, `Cancel`.

## Step 4: Payment Mode (`/paymentmode`)
1. `Payment Type` (`---Select---`, `Cash`, `Bank Transfer`, `Cheque`, `Demand Draft`)
- `Cash` / `Cheque`: no extra fields.
- `Bank Transfer`: `Bank Name` (Select2 + edit), `Bank Branch` (Select2 + edit), `Account Number` (`bankAccNo`).
- `Demand Draft`: `Bank Name` (Select2 + edit), `Bank Branch` (Select2 + edit), `DD Payable At` (`ddPayableAt`).
Footer: `Previous`, `Next` (disabled), `Submit`, `Cancel`.
