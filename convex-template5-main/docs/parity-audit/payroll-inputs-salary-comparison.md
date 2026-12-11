# Payroll Inputs > Salary Comparison — GreytHR vs IndiaPay

- **GreytHR Reference:** `https://victorchasex.greythr.com/ngapp/payroll/payrollinputs/salary` (`final_step_78.png`, 1440×900)
  - Breadcrumbs: `Home > Payroll > Salary`
  - Top card: `Employee Type: Current Employees`, `Search by Emp No/ Name`, `"Start searching to see specific employee details here"`
  - Lower card: `"Get going!"` / `"When you select an employee, salary details will show up here"`
- **IndiaPay Backend (`packages/backend/convex/salaries.test.ts`):** **PASS** (8 pass, 0 fail, 31 `expect()` calls, including `IP-02` cross-workspace isolation).
- **IndiaPay Frontend (`/en/admin/payroll/inputs`):** **PARTIAL** (GreytHR reference inspected at `1440×900`; IndiaPay `/en/admin/payroll/inputs` browser comparison pending).

## IndiaPay `/en/admin/payroll/inputs` Browser Verification (`1440×900`, `1280×800`, `390×844`, `320×700`)
- **HTTP Status:** `200`, `0` console errors, `0` HTTP 4xx/5xx responses.
- **Responsive:** **PASS** (`1440×900`: `step_108_shot_1_inputs_1440.png`, `390×844`: `step_114_shot_1_inputs_390.png`, `320×700`: `final_step_116.png`).
- **Parity Gap:** IndiaPay `/en/admin/payroll/inputs` implements monthly variable inputs (`Bonus`, `Variable Pay`, `Incentive`, etc.) rather than GreytHR's employee salary-structure search (`Employee Type: Current Employees`, `Search by Emp No/ Name`).
- **Overall Status:** **PARTIAL** (Backend `salaries.test.ts`: **PASS** 8/8; Responsive: **PASS**; GreytHR Salary UI parity: **PARTIAL**).

## Dedicated `/en/admin/payroll/inputs/salary` Browser Acceptance
- **HTTP Status:** `200`, `0` console errors, `0` HTTP 4xx/5xx responses.
- **Breadcrumbs & Controls:** `Home > Payroll > Salary`, `Employee Type` (`Current Employees`, `All Employees`, `Separated Employees`), `Search by Emp No/ Name`, both empty states (`"Start searching to see specific employee details here"` & `"Get going! When you select an employee, salary details will show up here"`).
- **Functional Search & Salary Structure:** Searching `"SYNTH"` -> selecting `Synthetic Alpha (SYNTH-A-001)` rendered `Monthly Gross: ₹40,000` and table row `2026-10-15 | ₹25,000 | ₹15,000 | ₹2,000 | ₹40,000`.
- **Responsive (`1440×900`, `1280×800`, `390×844`, `320×700`):** **PASS** (`step_126_shot_1_inputs_salary_1440.png`, `final_step_130.png`) — zero horizontal overflow, zero header overlap.
- **Overall Status:** **PASS** (Preserved `/en/admin/payroll/inputs` for variable inputs; Salary editing in GreytHR reference: `NOT TESTED`).
