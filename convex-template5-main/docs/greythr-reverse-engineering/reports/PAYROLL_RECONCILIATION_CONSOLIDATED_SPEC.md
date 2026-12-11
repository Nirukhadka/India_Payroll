# Payroll Reconciliation-Consolidated — GreytHR Reference Specification

- **Category:** Payroll Control (#5 in original gallery order)
- **GreytHR Template:** `payrollConsolidatedReconciliation`
- **Reference Inspected:** 2026-12-11 (read-only, `72cbb316-4890-4350-bc9d-0dd52ea94c2c`)
- **Configuration Screenshot:** `browser_evidence/72cbb316-4890-4350-bc9d-0dd52ea94c2c/step_1103_shot_1.png`
- **HTML Preview Screenshot:** `browser_evidence/72cbb316-4890-4350-bc9d-0dd52ea94c2c/step_1121_shot_1.png`

## 1. Configuration & Validation
- `From Payroll` (required): default blank; validation `"Please select From Payroll"`.
- `To Payroll` (required): default blank; validation `"Please select To Payroll"`.
- `Payroll Item` (dual-listbox, required): default empty; validation `"Please select Payroll Item"`.
  - Controls: `search pay item`, `Mark Income`, `Mark Deduct`, `Payroll Group` (`All` default), `Clear All`.
- `Options`:
  - `Show differences between the selected months` (checkbox, default `false`).
  - `Report Output Type`: `PDF` (default), `Excel (.xls)`, `HTML` (`TXT` not supported).
- `Generate` button: disabled until `From Payroll`, `To Payroll`, and at least one `Payroll Item` are selected.

## 2. Calculations & Report Structure
- **Heading:** `Payroll Consolidated Reconciliation Report for <ToMonth> (<FromMonth> - <ToMonth> )`
- **Columns:** `Components` | `<Month 1>` (`Head Count: N`) | ... | `<Month K>` (`Head Count: N`) | (optional `Differences` when enabled: `Value in To Month - Value in From Month`)
- **Rows:** Selected payroll items + `Total` row summing all selected items per month.
- **Footer:** `Created on: <timestamp>` | `Page 1 of 1`.
