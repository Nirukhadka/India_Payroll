# PF #8 — PF - Form 12A - PF Monthly Statement of Consolidation paid (Specification)

- **Category:** `PF - Provident Fund` (#8 of 26)
- **GreytHR Report Name:** `PF - Form 12A - PF Monthly Statement of Consolidation paid`
- **GreytHR Backend Key:** `form12A`
- **Inspection Status:** `SPECIFICATION COMPLETE` (Read-only GreytHR inspection via `72cbb316-4890-4350-bc9d-0dd52ea94c2c`)

## 1. Configuration Fields & Defaults
- **No of Subscriber as per last month:** (number, default `0`)
- **No of New Subscribers:** (number, default `0`)
- **No of Subscribers left Service:** (number, default `0`)
- **Include Past Employees** (checkbox, default `false`)
- **Generate Returns File** (secondary button)
- **Action Buttons:** `Generate` (enabled by default), `Options`, `Cancel`

## 2. Options Panel (`form12A/options/data`, 16 fields)
1. `Percentage of EDLI` (textbox, default `"0.50"`)
2. `PF Admin Percentage` (textbox, default `"1.10"`)
3. `EDLI Admin Percentage` (textbox, default `"0.005"`)
4. `Calc EDLI on Full` (checkbox, default `false`)
5. `Show VPF in PF Statement ?` (checkbox, default `false`)
6. `Round Off Form12A Values ?` (checkbox, default `false`)
7. `Exempted Type` (textbox, default `""`)
8. `Show employees for whom PF is zero` (checkbox, default `false`)
9. `Calculate PF EDLI Admin Charges under Challan No. 22 on full PF Basic` (checkbox, default `false`)
10. `Show Account No. 22` (checkbox, default `false`)
11. `Show EPS Basic` (checkbox, default `false`)
12. `EPS Basic Item` (dropdown, default `EPS BASIC`)
13. `Admin Percentage Item` (dropdown, default `TOTAL DEDUCTIONS`)
14. `EDLI Percentage Item` (dropdown, default `TOTAL DEDUCTIONS`)
15. `EDLI Admin Percentage Item` (dropdown, default `TOTAL DEDUCTIONS`)
16. `Report Output Type` (dropdown, default `PDF`; options: `HTML`, `PDF`, `Excel (.xls)`)

## 3. Output Structure (`FORM 12-A (REVISED)`)
- **Headings:**
  - `EMPLOYEES' PROVIDENT FUND ORGANISATION`
  - `( ONLY FOR ESTABLISHMENT )`
  - `FORM 12-A (REVISED)`
  - `EMPLOYEES' PROVIDENT FUND AND MISC. PRO. ACT 1952 - EMPLOYEES' PENSION SCHEME 1995 [PARA 20(4)]`
  - `Name and Address of the Establishment`, `Code No.`, `Currency period`, `Statement of contribution for the month of <Month Year>`, `Statutory rate of contribution: 12%`
- **Main Contribution Table (Columns 1–7):**
  - `Particulars (1)`, `Wages on which contributions are payable (2)`, `Amount of contribution` (`Recovered from the Employees` / `Payable by the Employer`) `(3)`, `Amount of contribution remitted` (`Employees' contribution` / `VPF` / `Employer's contribution`) `(4)`, `Amount of administrative charges due (5)`, `Amount of administrative charges remitted (6)`, `Date of remittance (7)`
  - Rows: `E.P.F. A/c. No. 01`, `Pension Fund A/c. No. 10`, `E.D.L.I. A/c. No. 21` (and `A/c. No. 22` if `Show Account No. 22` is enabled).
- **Lower Sections:**
  - `Total No. of Employees` (`(a) Contract`, `(b) Rest`, `(c) Total`)
  - `Name and Address of the bank in which the amount is remitted`
  - `Details of Subscribers` (`EPF`, `EPS`, `EDLI`): Last month, New Subscribers, Left service, `(Net) Total No. of Subscribers`
  - `Signature of the Employer (with office seal)`
