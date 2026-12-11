# Add Employee — Live Visual & DOM Comparison (GreytHR vs IndiaPay)

## 1. GreytHR Reference Evidence (`VERIFIED`)
- **Step 1 (Basic Information)**: `docs/greythr-reference/employee-payroll/greythr_add_employee_step1_full.png` (`118,821` bytes, `AX_NODES: 256`, `19` fields + inline validation messages: `"Please select valid employee series."`, `"Please enter valid employee no."`, `"Please enter the employee name."`, `"Please enter join date."`).
- **Steps 2–4 (Employee Position, Statutory Info, Payment Mode)**: Captured in reference screenshots (`media_1796709747762_835f2dcb.png`, `media_1796709798614_bfe69a3e.png`, `media_1796709821826_8d26e85e.png`); live CDP `Next` navigation was not executed to avoid mutating GreytHR production data.

## 2. IndiaPay (`http://localhost:3000/admin/employee/admin-ops/add-employee`)
- **Backend & Schema**: `VERIFIED` (`499/499` backend tests pass, `642/642` static pages built, `api.employees.add` persists all 15 extended fields).
- **Live Browser Side-by-Side Screenshots (`1440×900`, `1280×800`, `390×844`)**: `NOT VERIFIED` in Chrome CDP (`127.0.0.1:9222`) because `http://localhost:3000` is unauthenticated (`/login`) in that browser context.
