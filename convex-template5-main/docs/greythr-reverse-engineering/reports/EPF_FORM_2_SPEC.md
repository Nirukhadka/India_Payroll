# EPF Form 2 — GreytHR Reference Specification

- **Category:** PF - Provident Fund (#2 of 26 in original gallery order)
- **GreytHR Template:** `Form_2_EPF`
- **Reference Inspected:** 2026-12-11 (read-only, `72cbb316-4890-4350-bc9d-0dd52ea94c2c`)
- **Configuration Screenshot:** `browser_evidence/72cbb316-4890-4350-bc9d-0dd52ea94c2c/step_1183_shot_1.png`

## 1. Configuration & Output Formats
- `Payroll *`: required, default blank, validation `"Please select payroll"`.
- `All Employees` (default) / `Selected Employees`.
- `Options`: `Report Output Type`: `Excel (.xls)` (default), `HTML`, `PDF` (`TXT` not supported).
- `Generate` button: disabled until `Payroll` is selected.

## 2. Form Structure (Per Employee)
- `FORM - 2 (REVISED)` / `NOMINATION AND DECLARATION FORM FOR UN-EXEMPTED/EXEMPTED ESTABLISHMENTS`
- Member Particulars `1`–`9` (Name, Father's/Husband's Name, DOB, Sex, Marital Status, Account No, DOJ EPF/EPS, Permanent & Temporary Address).
- `PART - A (EPF)`: 6-column nominee table + footnotes & signature.
- `PART B (EPS) (Para 18)`: 5-column family members table + 5-column EPS nominee table + signature.
- `CERTIFICATE BY EMPLOYER`: certification text + employer signature + Place/Dated.
