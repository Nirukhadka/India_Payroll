# Add Employee — GreytHR vs IndiaPay Comparison

**Date:** 2026-12-07

## 1. GreytHR Reference Evidence
- **Status:** **PASS (Step 1 Read-Only via CDP)** — `docs/greythr-reference/add-employee-step1.png` & `add-employee-step1.json` (69 elements; `Previous`, `Next`, `Cancel`). Steps 2–5 / Submit marked `NOT TESTED — MUTATION REQUIRED` (strict read-only). See `docs/parity-audit/add-employee-greythr-rea-reference.md`.

## 2. IndiaPay Implementation & Backend Acceptance
- **Route:** `/en/admin/employee/admin-ops/add-employee` (`apps/app/src/app/[locale]/(admin)/admin/employee/admin-ops/add-employee/page.tsx`)
- **Backend Mutation:** `api.employees.add` (`packages/backend/convex/employees.ts`)
- **Backend Tests (`packages/backend/convex/employees.test.ts`):** **24 pass, 0 fail, 149 assertions** (`exit 0`).
- **Typecheck & Production Build:** `exit 0` (`633/633` static pages).

### Field-by-Field Mapping

| GreytHR Field | IndiaPay UI (`AddEmployeeFormData`) | Backend Argument (`employees.add`) | Database Field (`employees`) | Persistence Test | Status |
|---|---|---|---|---|---|
| Employee No / Series | `employeeNumberSeries`, `employeeNo` | `employeeCode` | `employeeCode` | `employees.test.ts` (Defect 1–3) | **PASS** |
| Name | `firstName`, `lastName` | `firstName`, `lastName` | `firstName`, `lastName` | `employees.test.ts` | **PASS** |
| Email / Mobile / DOB / Gender | `email`, `mobileNumber`, `dateOfBirth`, `gender` | `email`, `phone`, `dateOfBirth`, `gender` | `email`, `phone`, `dateOfBirth`, `gender` | `employees.test.ts` | **PASS** |
| Date of Joining & Status | `dateOfJoining`, `status` | `joiningDate`, `status` | `joiningDate`, `status` | `employees.test.ts` | **PASS** |
| Position (Dept, Desig, Div, Loc, Grade, Cost Center, Manager) | `department`, `designation`, `division`, `location`, `grade`, `costCenter`, `reportingManager` | `department`, `designation`, `division`, `location`, `grade`, `costCenter`, `reportingManagerId` | `department`, `designation`, `division`, `location`, `grade`, `costCenter`, `reportingManagerId` | `employees.test.ts` | **PASS** |
| Statutory (PAN, Aadhaar, UAN, ESI, PF) | `pan`, `aadhaar`, `uan`, `esiNumber`, `isPfApplicable`, `isEsiApplicable` | `panNumber`, `aadhaarNumber`, `uanNumber`, `esiIpNumber`, `isPfMember` | `panNumber`, `aadhaarNumber`, `uanNumber`, `esiIpNumber`, `isPfMember` | `employees.test.ts` | **PASS** |
| Payment Mode & Bank | `paymentMode`, `bankName`, `accountNumber`, `ifscCode` | `paymentMode`, `bankName`, `bankAccountNumber`, `ifscCode` | `paymentMode`, `bankName`, `bankAccountNumber`, `ifscCode` | `employees.test.ts` | **PASS** |
| Live Browser & Responsive (`1440×900`, `1280×800`, `390×844`, `320×700`) | `add-employee/page.tsx` | — | — | Browser automation unavailable (`RESOURCE_EXHAUSTED 429`) | **BLOCKED** |

## 3. Acceptance Separation
- **Backend Functional Acceptance:** **PASS** (`employees.test.ts`: 24 pass, 0 fail, 149 assertions; `tsc --noEmit`: exit 0; `next build`: 633/633 exit 0).
- **Actual Browser Acceptance:** **BLOCKED** (`RESOURCE_EXHAUSTED 429`).
- **Visual Parity (GreytHR REA):** **BLOCKED** (`RESOURCE_EXHAUSTED 429`).
- **Responsive Acceptance (`1440×900`, `1280×800`, `390×844`, `320×700`):** **BLOCKED** (`RESOURCE_EXHAUSTED 429`).
