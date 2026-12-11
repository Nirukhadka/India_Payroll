# PF #7 — PF - Form 10 - Consolidated statement of members leaving PF (Specification)

- **Category:** `PF - Provident Fund` (#7 of 26)
- **GreytHR Report Name:** `PF - Form 10 - Consolidated statement of members leaving PF`
- **GreytHR Backend Key:** `form10pf`
- **Inspection Status:** `SPECIFICATION COMPLETE` (Read-only GreytHR inspection via `72cbb316-4890-4350-bc9d-0dd52ea94c2c`)

## 1. Configuration Fields & Validation
- **Leaving between** (date input, **required**): Default `""`; validation message `Please select From Date`.
- **To** (date input, **required**): Default `""`; validation message `Please select To Date`.
- **Sort Order** (dropdown): Default `Employee No` (`Employee No`, `Leaving Date`, `Name`, `PF No`, `UAN No`).
- **Note Banner:** `Note: Always leaving date is used in the report`
- **Additional Control:** `Generate Returns File` button
- **Action Buttons:** `Generate` (disabled until both dates are filled), `Options`, `Cancel`

## 2. Options Panel (`form10pf/options/data`)
- **Show Employee No in Remarks** (checkbox): Default `false`
- **Show UAN No in Account Column** (checkbox): Default `false`
- **Report Output Type** (dropdown): Default `PDF` (`HTML`, `PDF`, `Excel (.xls)`)

## 3. Output Structure (FORM 10)
- **Headings:**
  - `FORM 10`
  - `Employees Provident Fund Organization`
  - `THE EMPLOYEES' PROVIDENT FUNDS SCHEME, 1952 [Paragraph 36(2)(a) & (b)] AND THE EMPLOYEES' PENSION SCHEME, 1995 [Paragraph 20(2)]`
  - `Return of the members leaving service during the month of <Month Year>`
  - `Name and Address of the Factory / <Company Name, Address>` | `CODE No. of the Factory/ Estt:`
- **Table Columns (1–7):**
  1. `Sl.No`
  2. `Account No`
  3. `Name of the Member`
  4. `Father's Name or Husband's Name (in case of married woman)`
  5. `Date of Leaving Service`
  6. `Reason for Leaving Service`
  7. `Remarks`
- **Footer & Statutory Attestation:**
  - `Date : <DD-MMM-YYYY>` | `Stamp of Factory / Estt.` | `Signature of the Employeer or other Authorised Officer`
  - Reason code legend `(a)`–`(i)` and retrenchment certificate.
