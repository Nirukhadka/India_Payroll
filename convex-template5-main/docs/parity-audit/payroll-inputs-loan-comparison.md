# Payroll Inputs > Loan Comparison — GreytHR vs IndiaPay

- **GreytHR Reference:** `https://victorchasex.greythr.com/ngapp/payroll/payrollinputs/loan` (`final_step_88.png`, 1440×900)
  - Breadcrumbs: `Home > Payroll > Loan`
  - Controls: `Employee Type: Current Employees`, `Search by Emp No/ Name`, `"Start searching to see specific employee details here"`
- **IndiaPay Backend (`packages/backend/convex/loanEngine.test.ts`):** **PASS** (4 pass, 0 fail, 4 `expect()` calls, `IP-08` upper bounds enforced).
- **IndiaPay Frontend (`/en/admin/payroll/loans`):** Browser verification in progress.

## IndiaPay `/en/admin/payroll/loans` Browser Verification (`1440×900`, `1280×800`, `390×844`, `320×700`)
- **HTTP Status:** `200`, `0` console errors, `0` HTTP 4xx/5xx responses.
- **Desktop (`1440×900`, `1280×800`):** **PASS** (`step_136_shot_1_loans_1440.png`) — 4 summary cards, 4 filter tabs, `Search employee or loan...`, `+ New Employee Loan`, 8-column table (`Employee`, `Loan Type`, `Principal`, `Rate & Tenure`, `Monthly EMI`, `Outstanding`, `Status`, `Actions`).
- **Mobile (`390×844`, `320×700`):** **FAIL (Responsive)** (`final_step_142.png`) — `676.3px` table overflows its card wrapper; at `320×700`, `+ New Employee Loan` and `All Records` tab clip past `304.8px`.
- **Overall Status:** **PARTIAL** (Backend `loanEngine.test.ts`: **PASS** 4/4; Desktop UI: **PASS**; Mobile responsive: **FAIL**).

## Mobile Remediation Retest (`390×844`, `320×700`)
- **390×844 (`step_148_shot_1_loans_fixed_390.png`):** **PASS** — Zero page-level horizontal overflow (`body.x = 0`, `main.x = 0`), table scrolls internally, `All Records` and `+ New Employee Loan` wrap cleanly without clipping.
- **320×700 (`final_step_150.png`):** **PASS** — Zero page-level horizontal overflow (`body.x = 0`, `main.x = 0`), table scrolls internally, `All Records` and `+ New Employee Loan` wrap cleanly without clipping.
- **Overall Status:** **PASS** (Desktop `1440×900`/`1280×800`: **PASS**; Mobile `390×844`/`320×700`: **PASS**; Backend `loanEngine.test.ts`: **PASS** 4/4).
