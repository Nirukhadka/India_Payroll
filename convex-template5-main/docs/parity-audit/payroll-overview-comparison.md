# Payroll Overview 1:1 Comparison — GreytHR vs IndiaPay (`1440×900`)

- **GreytHR Reference:** `https://victorchasex.greythr.com/ngapp/payroll/main/overview/` (`final_step_56.png`)
- **IndiaPay Target:** `https://livestock-try-represents-miscellaneous.trycloudflare.com/en/admin/payroll` (`final_step_6.png`)

| Element | GreytHR | IndiaPay | Visual Parity | Functional Parity |
|---|---|---|---|---|
| Global Top Nav | `Apps`, `VICTOR CHASEX`, 8 Payroll categories, `Search`, `Settings`, `Log Out` | `Apps`, `VICTOR CHASEX`, 8 Payroll categories, `Search Anything`, `AI Assistant`, `Settings`, `Sign Out` | PASS | PASS |
| Breadcrumbs & Context | `Home > Payroll`, `Payroll Month: Dec'26`, `All` filter | `Home > Payroll`, `Payroll Month: Nov'26`, `Employee Filter: All`, `Recent Activity` | PASS | PASS |
| FY Month Strip | `Apr 2026`..`Mar 2027` with locks & `New` badge | `Apr 2026`..`Mar 2027` with locks & `New` badge | PASS | PASS |
| Cutoff & Process CTA | `Cutoff from ...`, `Edit`, `Process Payroll` | `Cutoff from ...`, `Edit Cutoff`, `Process Payroll` | PASS | PASS |
| Financial & Employee Cards | `Payout Details` (Net, Gross, Deductions, Work Days) + `Employee Details` | `Payout Details` (`₹86,000`, `₹90,000`, `₹4,000`, `30`) + `Employee Details` (`2`) | PASS | PASS |
| Lock / Release Controls | `Payroll Inputs`, `Employee View Release`, `Update Payslips`, `IT Statement`, `Payroll` | All 5 controls present with active state | PASS | PASS |
| Lower Status Cards (6) | `Negative Salary`, `Stop Salary`, `Settled`, `Hold`, `Payout Pending`, `Locations Without PT State` | All 6 cards present | PASS | PASS |
| Console / Network | 2 pre-existing Angular console errors on GreytHR | 0 console errors, 0 failed requests (`37` requests) | PASS | PASS |

## Responsive Parity Results (`/en/admin/payroll`)
- **1440×900:** **PASS** (`final_step_6.png`, 0 overflow, 0 console errors)
- **1280×800:** **PASS** (`step_14_shot_1.png`, 0 overflow, 0 clipping)
- **390×844:** **FAIL** (`step_18_shot_1.png`, header nav `Process`–`Setup` offscreen, `Recent Activity` clipped)
- **320×700:** **FAIL** (`step_20_shot_1.png`, header nav overlaps `AI Assistant`/`Settings`/`Sign Out`, `Recent Activity` offscreen)

## Final Mobile Retest (After `AdminTopbar` Fix)
- **390×844:** **PASS** (`final_step_42.png`, zero overlap, zero `[occluded]` flags, `Recent Activity` wraps cleanly).
- **320×700:** **PASS (Header)** (`step_40_shot_1.png`, zero overlap, zero `[occluded]` flags; `Recent Activity` right border touches scrollbar by ~3.5px).
