# Payroll Inputs > Income Tax Comparison — GreytHR vs IndiaPay

## 1. GreytHR Reference Inspection
- **Status:** **BLOCKED** (`RESOURCE_EXHAUSTED (code 429)` on browser subagent `d5700893-7b31-4ee4-90e6-62dc772231c5`).
- **Next:** Inspect GreytHR `Payroll > Payroll Inputs > Income Tax` in strict READ-ONLY mode once browser quota resets.

## 2. IndiaPay Backend & Tax Calculation Acceptance
- **Route:** `/en/admin/payroll/income-tax` (`apps/app/src/app/[locale]/(admin)/admin/payroll/income-tax/page.tsx`)
- **Backend Suites (`declarations.test.ts` + `statutoryTds.test.ts`):** **27 pass, 0 fail, 121 assertions** (`exit 0`).

| Area | Status | Evidence / Notes |
|------|--------|------------------|
| Declaration retrieval & FY filtering | **PASS** | `api.declarations.listDeclarations({ workspaceId, financialYear })` wired with `FY 2026–2027` & `FY 2025–2026`. |
| Declaration review (Approve / Reject) | **PASS** | `api.declarations.reviewDeclaration` wired for `submitted` declarations; tested in `declarations.test.ts`. |
| Statutory TDS calculation (New & Old Regime) | **PASS** | `calculateAnnualTds` wired for `Income`, `Exemptions`, `Deductions`, `House Property`, `Regime`, `Result`; 21/21 tests pass in `statutoryTds.test.ts`. |
| Authorization, isolation & audit logging | **PASS** | `requireRole(..., ["admin"])`, workspace isolation, and `declaration.review` audit events verified in `declarations.test.ts`. |
| Previous Employer / Perquisite / Others tabs | **NOT TESTED / GAP** | Explicitly marked pending GreytHR reference inspection. |

## 3. Tax Calculation Correctness (FY 2026–2027)
- **Status:** **PASS** (for supported New & Old Regime components; `statutoryTds.test.ts`: 21 pass, 0 fail, 98 assertions).
  - **New Regime (Sec 115BAC):** Standard deduction ₹75,000; ₹0–₹4L (0%), ₹4L–₹8L (5%), ₹8L–₹12L (10%), ₹12L–₹16L (15%), ₹16L–₹20L (20%), ₹20L–₹24L (25%), >₹24L (30%); Sec 87A rebate up to ₹60,000 (resident) + marginal relief; 4% Health & Education Cess.
  - **Old Regime:** Standard deduction ₹50,000; Sec 80C capped at ₹1,50,000; Sec 80D, 80CCD(1B), Sec 24(b) Home Loan Interest, HRA exemption.
  - **Unsupported / Pending:** `Previous Employer`, `Perquisite`, and `Others` tabs are not yet modeled in `taxDeclarations` / `statutoryTds.ts`.

## 4. Visual Parity & Responsive Acceptance (`1440×900`, `1280×800`, `390×844`, `320×700`)
- **Visual Parity:** **BLOCKED** (GreytHR REA browser subagent `d5700893-7b31-4ee4-90e6-62dc772231c5` hit `RESOURCE_EXHAUSTED (code 429)`).
- **Responsive Acceptance:** **BLOCKED** (pending browser quota reset).
- **Overall Module Status:** **PARTIAL / BLOCKED** (Backend & TDS calculation: **PASS**; GreytHR REA & Browser acceptance: **BLOCKED**).
