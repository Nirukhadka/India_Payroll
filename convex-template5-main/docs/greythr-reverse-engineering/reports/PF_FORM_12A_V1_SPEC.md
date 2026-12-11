# PF #9 — PF - Form 12A - PF Monthly Statement of Consolidation paid V1 (Specification)

- **Category:** `PF - Provident Fund` (#9 of 26)
- **GreytHR Report Name:** `PF - Form 12A - PF Monthly Statement of Consolidation paid V1`
- **GreytHR Backend Key:** `form12AV1`
- **Inspection Status:** `SPECIFICATION COMPLETE` (Read-only GreytHR inspection via `72cbb316-4890-4350-bc9d-0dd52ea94c2c`)

## 1. Configuration Fields & Defaults
- **No of Subscriber as per last month:** (number, default `""` / blank)
- **No of New Subscribers:** (number, default `""` / blank)
- **No of Subscribers left Service:** (number, default `""` / blank)
- **Include Past Employees** (checkbox, default `false`)
- **Generate Returns File** (secondary button)
- **Action Buttons:** `Generate` (enabled by default), `Options`, `Cancel`

## 2. Options Panel (`form12AV1/options/data`, 5 fields)
1. `Show VPF in PF Statement ?` (checkbox, default `false`)
2. `Round Off Form12A Values ?` (checkbox, default `false`)
3. `Show Account No. 22` (checkbox, default `false`)
4. `Exempted Type` (textbox, default `""`)
5. `Report Output Type` (dropdown, default `PDF`; options: `HTML`, `PDF`, `Excel (.xls)`)

## 3. Output Structure (`FORM 12-A (REVISED)`)
- **Differences vs. PF #8 (`form12A`):**
  - Simplified 5-option panel (no percentage/item-mapping fields).
  - Blank subscriber spinbuttons auto-compute `Details of Subscribers` from payroll/employee data.
  - `A/c. No. 21` Admin Due/Remitted is `0.00`.
  - `Signature of the Employer (with office seal)` appears side-by-side to the right of `Details of Subscribers`.
