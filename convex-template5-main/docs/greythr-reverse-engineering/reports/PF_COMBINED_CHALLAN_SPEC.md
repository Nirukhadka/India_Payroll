# PF - Combined Challan Report — GreytHR Reference Specification

- **Category:** PF - Provident Fund (#4 of 26 in original gallery order)
- **GreytHR Template:** `combinedChallanReport`
- **Reference Inspected:** 2026-12-11 (read-only, `72cbb316-4890-4350-bc9d-0dd52ea94c2c`)
- **Configuration Screenshot:** `browser_evidence/72cbb316-4890-4350-bc9d-0dd52ea94c2c/step_1244_shot_1.png`
- **HTML Preview Screenshot:** `browser_evidence/72cbb316-4890-4350-bc9d-0dd52ea94c2c/step_1274_shot_1.png`

## 1. Configuration & Output Formats
- `Include Past Employees` (checkbox, default `false`).
- `Options` (20 fields): `Family Pension Fund Item`, `Show EPS Basic`, `EPS Basic Item`, `PF Admin Percentage` (`1.10`), `Percentage of EDLI` (`0.50`), `Suppress Employee Charges For Account 21`, `EDLI Admin Percentage` (`0.005`), `Calc EDLI on Full`, `Include VPF in PF`, `Depositor Name`, `Payment Type` (`Cash` / `Cheque`), `Account Group No`, `ESI Bank Name` (`STATE BANK OF INDIA`), `Suppress Administrative Charges For Account 21`, `Show employees for whom PF is zero`, `Calculate PF EDLI Admin Charges under Challan No. 22 on full PF Basic`, `Admin Percentage Item`, `EDLI Percentage Item`, `EDLI Admin Percentage Item`, `Report Output Type`: `PDF` (default), `Excel (.xls)`, `HTML` (`TXT` not supported).

## 2. Output Structure & Reference Note
- **Heading:** `COMBINED CHALLAN OF A/C.NO.1, 2, 10, 21 & 22` / `STATE BANK OF INDIA` / `EMPLOYEES' PROVIDENT FUND ORGANISATION` / `(USE SEPARATE CHALLAN FOR EACH MONTH)`
- **Note:** GreytHR's own BIRT HTML preview threw a PostgreSQL syntax error on `Table (id = 2353)` (`ERROR: syntax error at or near ")"`), rendering an empty 7-column `TOTAL` row. IndiaPay implements the standard EPFO A/c 1, 2, 10, 21, 22 breakdown cleanly.
