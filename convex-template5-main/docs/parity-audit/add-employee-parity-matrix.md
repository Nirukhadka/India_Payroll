# Add Employee — Parity Matrix

| Feature | GreytHR Reference | IndiaPay Implementation | Status | Required Fix |
|---|---|---|---|---|
| 4-Step Wizard (`Basic Info`, `Position`, `Statutory`, `Payment Mode`) | `addemployee/basic-info` | `/en/admin/employee/admin-ops/add-employee` | **MATCH** | None |
| Step 1–4 Field Persistence & Validation | Required + format checks | `add-employee/page.tsx` + `employees.add` | **MATCH** | None |
| Duplicate Employee Number Prevention | Unique per workspace | `employees.add` & `employees.update` | **MATCH** | None |
| Steps 2–4 & Success Screen Live GreytHR DOM | Guarded by Step 1 mutation | `add-employee/page.tsx` (implemented) | **NOT VERIFIED** | Live verification requires Step 1 submission |

## Separated Acceptance Metrics
- **A. Reference Inspection Coverage:** **PARTIAL** (Step 1 `basic-info` captured via CDP; Steps 2–5 `NOT VERIFIED` — no authorized GreytHR sandbox for mutation).
- **B. Visual Parity:** **NOT VERIFIED** (pending IndiaPay live browser screenshots vs GreytHR).
- **C. Functional Parity:** **PASS (Backend) / NOT VERIFIED (Live Browser)** (`employees.test.ts`: 24 pass, 0 fail, 149 assertions).
- **D. Backend Correctness:** **PASS** (`employees.test.ts`: 24/24, `tsc --noEmit`: exit 0, `next build`: 633/633 exit 0).
- **E. Responsive Compatibility (`1440×900`, `1280×800`, `390×844`, `320×700`):** **PASS** (0 horizontal overflow & 0 console errors across all 4 viewports via CDP).
