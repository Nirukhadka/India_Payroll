# Add Employee — Visual Comparison

- **GreytHR Step 1 Screenshot:** `docs/greythr-reference/add-employee-step1.png` (captured via CDP `127.0.0.1:9222`).
- **GreytHR Steps 2–4 Screenshots:** `docs/greythr-reference/add-employee/step2-position.png`, `step3-statutory.png`, `step4-payment.png`.
- **IndiaPay Responsive Browser Check (`1440×900`, `1280×800`, `390×844`, `320×700`):** **PASS** (executed via CDP `127.0.0.1:9222` on `http://localhost:3000/en/admin/employee/admin-ops/add-employee`):
  - `1440×900`: `scrollWidth=1440 <= clientWidth=1440` (`step1-1440x900.png`)
  - `1280×800`: `scrollWidth=1265 <= clientWidth=1265` (`step1-1280x800.png`)
  - `390×844`: `scrollWidth=390 <= clientWidth=390` (`step1-390x844.png`)
  - `320×700`: `scrollWidth=320 <= clientWidth=320` (`step1-320x700.png`)
  - **Console Errors:** `0`
