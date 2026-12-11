# PF #11 — Form 19 - PF Composite Claim form ( Aadhar ) (Specification)

- **Category:** `PF - Provident Fund` (#11 of 26)
- **GreytHR Report Name:** `Form 19 - PF Composite Claim form ( Aadhar )`
- **GreytHR Backend Key:** `form19_PF_Composite_Claim_form_Aadhar`
- **Inspection Status:** `SPECIFICATION COMPLETE` (Read-only GreytHR inspection via `72cbb316-4890-4350-bc9d-0dd52ea94c2c`)

## 1. Configuration Fields & Validation
- **Employee Selection** (radio group):
  - `All Employees` (default checked)
  - `Selected Employees` (unchecked)
- **Action Buttons:** `Generate` (enabled by default), `Options`, `Cancel`

## 2. Options Panel (6 fields)
1. `Claim applied for : Final PF Settlement` (checkbox, default `false`)
2. `Pension Withdrawal Benefits` (checkbox, default `false`)
3. `PF Part Withdrawal` (checkbox, default `false`)
4. `PF Withdrawal Amount` (textbox, default `""`)
5. `Purpose of PF Part Withdrawal` (dropdown, default `--Select--`, 10 Para 68 purposes)
6. `Report Output Type` (dropdown, default `PDF`; options: `HTML`, `PDF`, `Excel (.xls)`)

## 3. Output Structure (Per-Employee Composite Claim Form (Aadhar))
- **Header:** `www.epfindia.gov.in` | `Mobile Number` | `EMPLOYEES’ PROVIDENT FUNDS ORGANISATION` / `COMPOSITE CLAIM FORM (AADHAR)` / `[ FORM NO. – 19 (PF FINAL SETTLEMENT) / 10C (PENSION WITHDRAWAL BENEFITS) / 31 (PF PART WITHDRAWAL)]`
- **Numbered Sections 1–9:**
  1. `Claim applied for :` (`i) Final PF Settlement`, `ii) Pension Withdrawal Benefits`, `iii) P.F. Part Withdrawal`)
  2. `Name of the member: (IN CAPITAL LETTERS)`
  3. `Universal Account Number (UAN)`
  4. `Aadhar Number:`
  5. `Date of joining the establishment :`
  6. `a. Purpose of PF PART Withdrawal`, `b. Amount (in Rs.):` (default `0.00`), `c. For purpose of Site/House/Flat...` + 10-row Para 68 table (`i`–`x`)
  7. `Date of leaving service:`
  8. `a. Permanent Account No.(PAN):` & `b. Reason of leaving Service:`
  9. `Full Postal address`
- **Certification & Signatory:** 2 certification paragraphs + `Member’s Signature`
