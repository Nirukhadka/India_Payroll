# PF #14 — PF - Form 6A - Consolidated Statement For Contribution Card (Specification)

- **Category:** `PF - Provident Fund` (#14 of 26)
- **GreytHR Report Name:** `PF - Form 6A - Consolidated Statement For Contribution Card`
- **GreytHR Backend Key:** `form6A`
- **Inspection Status:** `SPECIFICATION COMPLETE` (Read-only GreytHR inspection via `72cbb316-4890-4350-bc9d-0dd52ea94c2c`)

## 1. Configuration Fields & Validation
- **From** (`fromMonth`, dropdown, **required**): Default blank (`""`); validation message `Please specify valid from date.`.
- **Employee Selection** (radio group): `All Employees` (default checked) / `Selected Employees` (validation `Please select Employee` if none selected).
- **Action Buttons:** `Generate` (disabled until `From` is selected), `Options`, `Cancel`.

## 2. Options Panel (`form6A`, 8 fields)
1. `Show VPF Contributors Count` (checkbox, default `false`)
2. `Show Remarks` (checkbox, default `false`)
3. `Show Date Of Remittance` (checkbox, default `false`)
4. `PF Admin Percentage` (textbox, default `"1.10"`)
5. `Percentage of EDLI` (textbox, default `"0.50"`)
6. `EDLI Admin Percentage` (textbox, default `"0.005"`)
7. `Calc EDLI on Full` (checkbox, default `false`)
8. `Report Output Type` (dropdown, default `PDF`; **options: `HTML`, `PDF` only** — no Excel or TXT).

## 3. Output Structure (`Form - 6A REVISED`)
- **Header:** `EMPLOYEES' PROVIDENT FUND SCHEME, 1952 (PARAGRAPH 43) AND THE EMPLOYEES' PENSION SCHEME, 1995 [PARAGRAPH 20(4)]` | `Form - 6A REVISED` | `Annual Statement of Contribution for the Currency period...` | `Statutory Rate of Contribution: 12%`
- **Member Contribution Table (Columns 1–9):**
  1. `Sl No`
  2. `Account. No.`
  3. `Name of the Member`
  4. `Wages retaining, allowance(if any) and D.A.`
  5. `Amount of Worker's Contributions` (`EPF a`, `Total c`)
  6. `Employer's Contributions` (`EPF a`, `EPS b`, `Total c`)
  7. `Refund of Advance`
  8. `Rate of Higher Voluntary Contribution if any`
  9. `Remarks`
  - `Total` row summing Wages, Worker EPF, Employer EPF, Employer EPS, Employer Total, Refund of Advance.
- **Reconciliation of Remittances Table:** `No`, `Month`, `A/c No. 1`, `A/c No. 10`, `A/c No. 21`, `A/c No. 2`, `EDLI ADM charges 0.01%`, `Date of Remittances` + `Total` row.
- **Footer:** `Aggregate of total costs 5 + 6 + 7`, Form 3A certification, `Signature of Employer (with office seal)`, and `Note :` items `i)`–`iii)`.
