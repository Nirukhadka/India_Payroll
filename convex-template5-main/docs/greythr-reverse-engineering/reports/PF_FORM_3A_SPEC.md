# PF #12 — PF - Form 3A (Specification)

- **Category:** `PF - Provident Fund` (#12 of 26)
- **GreytHR Report Name:** `PF - Form 3A`
- **GreytHR Backend Key:** `form3A`
- **Inspection Status:** `SPECIFICATION COMPLETE` (Read-only GreytHR inspection via `72cbb316-4890-4350-bc9d-0dd52ea94c2c`)

## 1. Configuration Fields & Validation
- **From Date** (date input, **required**): Default `""`; validation message `Please select From date`.
- **To Date** (date input, **required**): Default `""`; validation message `Please select To date`.
- **Employee Selection** (radio group): `All Employees` (default checked) / `Selected Employees` (unchecked).
- **Action Buttons:** `Generate Returns File`, `Generate EDI Format`, `Generate` (disabled until both dates are filled), `Options`, `Cancel`.

## 2. Options Panel (`form3A`, 9 fields)
- **Textboxes (4):**
  1. `Form 3A Employee Contribution` (default `"Yes/No"`)
  2. `Form 3A Voluntary Contribution` (default `"Yes/No"`)
  3. `Form 3A Statutory Rate From` (default `"10"`)
  4. `Form 3A Statutory Rate To` (default `""`)
- **Checkboxes (4, all default `false`):**
  1. `Do not round off values`
  2. `Show VPF`
  3. `Show paid month in report title`
  4. `Generate with PF arrears`
- **Dropdown (1):**
  1. `Report Output Type`: Default `PDF` (`HTML`, `PDF`, `Excel (.xls)`)

## 3. Output Structure (Per-Employee `Form - 3A (Revised)`)
- **Header:** `( For Unexempted Establishments Only )` | `EMPLOYEES' PROVIDENT FUND ORGANISATION` | `THE EMPLOYEES' PROVIDENT FUND SCHEME, 1952 [Paras 35 & 42 ] AND THE EMPLOYEES' PENSION SCHEME, 1995 [Para 19]` | `Form - 3A (Revised)` | `Contribution Card for currency period from <From Date> to <To Date>`
- **Member & Establishment Particulars (Items 1–8):**
  - `1. Account No.` | `5. Statutory Rate of Contribution`
  - `2. Name / Surname` | `6. Voluntary Higher Rate of Employees' Contribution if any`
  - `3. Father's / Husband's name.` | `7. Employees' Contribution on higher wages to EPF`
  - `4. Name and Address of the Factory / Establishment` | `8. Voluntary Contribution to Pension Fund on higher wages`
- **Monthly Contribution Table (Columns 1–8):**
  - `Month (1)`, `Amount of Wages (2)`, `E.P.F (3)`, `E.P.F Contribution (4)`, `Pension Fund Contribution 8 1/3 % (5)`, `Ref. of Advance (6)`, `Period of non contributory service (if any) No of days (7)`, `Remarks (8)`
  - Rows: monthly rows, `Supplimentary if any`, and total row summing columns 2–5.
- **Certification & Footer:** EPFO remittance certification + `Date` + `Signature of Employer with Office Seal`.
