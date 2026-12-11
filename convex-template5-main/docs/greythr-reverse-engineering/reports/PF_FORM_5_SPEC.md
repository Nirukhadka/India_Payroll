# PF #13 — PF - Form 5 - Consolidated statement of members joining PF (Specification)

- **Category:** `PF - Provident Fund` (#13 of 26)
- **GreytHR Report Name:** `PF - Form 5 - Consolidated statement of members joining PF`
- **GreytHR Backend Key:** `form5`
- **Inspection Status:** `SPECIFICATION COMPLETE` (Read-only GreytHR inspection via `72cbb316-4890-4350-bc9d-0dd52ea94c2c`)

## 1. Configuration Fields & Validation
- **Joined between** (`fromDate`, **required**): Default `""`; validation message `Please select From Date`.
- **To** (`toDate`, **required**): Default `""`; validation message `Please select To Date`.
- **First Payroll Employees** (checkbox): Default `false`.
- **Sort by** (dropdown): Default `Employee No` (`Employee No`, `Join Date`, `Name`, `PF No`).
- **Action Buttons:** `Generate Returns File`, `Generate` (disabled until both dates are filled), `Options`, `Cancel`.

## 2. Options Panel (`form5`, 4 fields)
1. `Use PFJoinDate in FORM5` (checkbox, default **`true`**)
2. `Show EmployeeNo in Remarks in FORM5 and FORM10 Reports` (checkbox, default **`true`**)
3. `Show Zero PF employees` (checkbox, default `false`)
4. `Report Output Type` (dropdown, default `PDF`; options: `HTML`, `PDF`, `Excel (.xls)`)

## 3. Output Structure (`FORM 5`)
- **Header:**
  - `FORM 5`
  - `Employees' Provident Fund Organisation`
  - `THE EMPLOYEES' PROVIDENT FUND SCHEME, 1952 [Paragraph 36(2)(a)] AND THE EMPLOYEES' PENSION SCHEME, 1995 [Paragraph 20(4)]`
  - `Return of Employees' qualifying for membership of the Employees' Provident Fund, Employees' Pension Fund & Employees' Deposit Linked Insurance Fund for the first time during the month of <Month Year>`
  - `Name and Address of the Factory / Estt: <Company Name, Address>` | `CODE NO. of the Factory/ Estt:`
- **Columns (numbered 1–9):**
  1. `Sl No`
  2. `Account No`
  3. `Name of Employee`
  4. `Father's Name (or Husband's Name in case of married woman)`
  5. `Date of Birth`
  6. `Sex`
  7. `Date of joining the Fund`
  8. `Total period of previous service as on the date of joining the Fund (Enclose scheme certificate if applicable)`
  9. `Remarks` (`Emp No: <...>` when `Show EmployeeNo in Remarks` is enabled)
- **Signatory & Footer:** `Date` | `Stamp of the Factory / Estt.` | `Signature of the Employer or other Authorised Officer of the Factory / Establishment` | `Page 1 of 1`.
