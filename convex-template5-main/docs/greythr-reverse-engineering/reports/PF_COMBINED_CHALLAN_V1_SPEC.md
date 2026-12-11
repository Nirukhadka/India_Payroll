# PF #5 — PF - Combined Challan Report V1 (Specification)

- **Category:** `PF - Provident Fund` (#5 of 26)
- **GreytHR Report Name:** `PF - Combined Challan Report V1`
- **GreytHR Backend Key:** `combinedChallanReportV1`
- **Inspection Status:** `SPECIFICATION COMPLETE` (Read-only GreytHR inspection via `72cbb316-4890-4350-bc9d-0dd52ea94c2c`)
- **IndiaPay Implementation Status:** `NOT STARTED`

## 1. Configuration Fields & Validation
- **PF Filing Location** (dropdown, **required**):
  - Default: blank/unset
  - Validation message: `Please select PF filing location`
  - `Generate` button remains disabled (`btn btn-generate disabled`) until a location is selected.
  - Options: `----ALL----`
- **Include Past Employees** (checkbox):
  - Default: `false` (unchecked)
- **Action Buttons:** `Generate`, `Options`, `Cancel`

## 2. Options Panel (`combinedChallanReportV1/options/data`)
- **Checkboxes** (6 total, all default `false`):
  1. `Show EPS Basic`
  2. `Suppress Employee Charges For Account 21`
  3. `Suppress Administrative Charges For Account 21`
  4. `Include VPF in PF`
  5. `Show employees for whom PF is zero`
  6. `Generate with PF arrears`
- **Textboxes** (3 total):
  1. `Depositor Name` (default `""`)
  2. `Account Group No` (default `""`)
  3. `ESI Bank Name` (default `"STATE BANK OF INDIA"`)
- **Dropdowns** (2 total):
  1. `Payment Type`: Default `Cash` (options: `Cash`, `Cheque`)
  2. `Report Output Type`: Default `PDF` (options: `HTML`, `PDF`, `Excel (.xls)`)

## 3. Output Structure (HTML Preview)
- **Top Header:**
  - `COMBINED CHALLAN OF A/C.NO.1, 2, 10, 21 & 22` / `<ESI Bank Name>` / `EMPLOYEES' PROVIDENT FUND ORGANISATION` / `(USE SEPARATE CHALLAN FOR EACH MONTH)`
  - Top-right: `ORIGINAL/DUPLICATE/ TRIPLICATE/ QUADRUPLICATE`
- **Establishment & Wages Summary Block:**
  - `Establishment Code No.`, `Account Group No.`, `Pay Type Cheque/Cash`
  - `Dues for the Month of:` `Employee's Share` (MM / YYYY), `Employer's Share` (MM / YYYY), `Date of Payment`
  - `Total No. of Subscriber`: `A/c 1`, `A/c 10`, `A/c 21`
  - `Total Wages Due`: `A/c 1`, `A/c 10`, `A/c 21`
- **Main Challan Table (`PART-01`):**
  - Columns: `Sl No.`, `Particular`, `A/c No.1`, `A/c No.2`, `A/c No.10`, `A/c No.21`, `A/c No.22`, `TOTAL` (under `AMOUNT(in Rupees)`)
  - Rows:
    1. `Employer's Share of Cont.`
    2. `Employee's Share of Cont.`
    3. `Administrative Charges`
    4. `Inspection Charges`
    5. `Penal Damages`
    6. `Miscellaneous Payments`
    7. `Past Accumulations`
  - `TOTAL` row + `Amount In Words`
- **Bank & Employer Sections:**
  - `(for Bank's use only)`: `Name of Establishment`, `Address`, `Name of the Depositor`, `Signature of the Depositor`, `Amount Received Rs.`, `For Cheques only`, `Date of Presentation`, `Date of Realisation`, `Branch Name`, `Branch Code No.`
  - `(TO BE FILLED IN BY EMPLOYER)`: `Name of the Bank`, `Cheque No.`, `Date`
  - Footer: `Page 1 of 1`
