# Process Payroll — Visual Comparison

- **GreytHR Reference**: `docs/greythr-reference/employee-payroll/greythr_process_payroll.png` (`https://victorchasex.greythr.com/ngapp/payroll/`).
- **Layout**: Centered checklist card with `Completed Tasks`, `Reset`, `Process Payroll`, and `Cancel` actions.
- **IndiaPay**: `/en/admin/payroll/process` (`apps/app/src/app/[locale]/(admin)/admin/payroll/process/page.tsx`) implements the same pre-payroll checklist and processing workflow.
- **IndiaPay (`1440×900`, `1280×800`, `390×844`)**:
  - `indiapay_process_payroll_1440x900.png` (`overflow: false`)
  - `indiapay_process_payroll_1280x800.png` (`overflow: false`)
  - `indiapay_process_payroll_390x844.png` (`overflow: false`)
  - **Status**: `VERIFIED` — all 3 viewports render `/en/admin/payroll/process` cleanly with zero horizontal overflow.
