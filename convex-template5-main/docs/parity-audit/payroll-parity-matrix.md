# Payroll — Parity Matrix

| Feature | GreytHR Reference | IndiaPay Implementation | Status |
|---|---|---|---|
| 8 Payroll Top Navigation Categories | `Information`, `Payroll Inputs`, `Process`, `Verify`, `Payout`, `Published Info`, `Admin`, `Setup` | `payroll-header.tsx` + `admin-topbar.tsx` | **MATCH** |
| Payroll Month Selector | `Payroll Month: Dec'26` | `PayrollHeader` month selector | **MATCH** |
| Payroll Inputs (11 Modules) | GreytHR Payroll Inputs | All 11 IndiaPay routes + Convex backend | **MATCH** (Backend) |
| Payroll Process, Verify & F&F | GreytHR Process & Verify | `payrollLifecycle.ts`, `payroll.ts`, `fnfSettlement.ts` | **MATCH** (Backend) |
| Payslip PDF Branding | VICTOR CHASEX | `payslip-pdf.ts` + `payslipPdfGenerator.ts` | **MATCH** |
