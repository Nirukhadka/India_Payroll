# GreytHR Payroll — Interaction Inventory

- **Top Navigation Triggers:** `Information`, `Payroll Inputs`, `Process`, `Verify`, `Payout`, `Published Info`, `Admin`, `Setup`
- **Context Controls:** `Payroll Month: Dec'26`, `search`, `Settings`, `Log Out`
- **IndiaPay Matching Implementation:** `admin-topbar.tsx` + `payroll-header.tsx` (all 8 dropdowns unclipped via `flex-wrap`, `overflow-hidden` removed)
- **Backend & Build Verification:** `534 pass, 0 fail, 2,897 assertions` (`exit 0`), `tsc --noEmit` (`exit 0`), `next build` (`633/633`, `exit 0`).
