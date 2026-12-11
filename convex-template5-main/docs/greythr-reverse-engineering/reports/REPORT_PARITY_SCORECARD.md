# Reports Parity Scorecard (191-Report Program)

- **Authoritative GreytHR Inventory:** 191 reports (across 27 categories)
- **REA Inspected & Specified:** `31 / 191`
- **Implemented (Backend + UI):** `31 / 191`
- **Built & Deployed (`cheerful-herring-749`):** `31 / 191`
- **Browser E2E Verified (`1920×1080`):** `31 / 191` (Payroll Payout 12/12, Payroll Control 6/6, PF - Provident Fund 13/26)
- **Output Comparison Passed:** `0 / 191` (host-side reference file comparison blocked)
- **Accepted:** `0 / 191`

### Latest Verification Update (2026-12-11)
- **PF #13 — PF - Form 5 - Consolidated statement of members joining PF (`/en/admin/reports/pf-form-5`)**: **BROWSER E2E PASS (NOT ACCEPTED)**
  - Implemented `getPfForm5` (`packages/backend/convex/reports.ts`, deployed to `cheerful-herring-749` via `task-48492`) and `pf-form-5/page.tsx`.
  - Live E2E (`bd2525e3-44e8-45bb-bb15-27b434b5abd9`, `1920×1080`): `Joined between` / `To` required validation, `Sort by` (4 options), `First Payroll Employees`, all 4 Options (`Use PFJoinDate in FORM5` default `true`, `Show EmployeeNo in Remarks` default `true`, `Show Zero PF employees`, `Report Output Type`), `FORM 5` 9-column preview with 13 populated joining employees, `Generate Returns File`, `Download PDF (.pdf)`, and `Download Excel (.xlsx)` all passed (`0` console errors, `0` failed network requests out of 14).
- **PF #12 — PF - Form 3A (`/en/admin/reports/pf-form-3a`)**: **BROWSER E2E PASS (NOT ACCEPTED)**
  - Implemented `getPfForm3A` (`packages/backend/convex/reports.ts`, deployed to `cheerful-herring-749` via `task-48298`) and `pf-form-3a/page.tsx`.
  - Live E2E (`bd2525e3-44e8-45bb-bb15-27b434b5abd9`, `1920×1080`): `From Date` / `To Date` required validation, `All Employees` / `Selected Employees` (15 employee names), all 9 Options, 15 `Form - 3A (Revised)` cards (items 1–8, 8-column monthly table, `Supplimentary if any`, `TOTAL`, certification, `Signature of Employer with Office Seal`), `Generate Returns File`, `Generate EDI Format`, `Download PDF (.pdf)`, and `Download Excel (.xlsx)` all passed (`0` console errors, `0` failed network requests out of 14).
- **PF #11 — Form 19 - PF Composite Claim form ( Aadhar ) (`/en/admin/reports/pf-composite-claim-aadhar`)**: **BROWSER E2E PASS (NOT ACCEPTED)**
  - Implemented `getPfCompositeClaimAadhar` (`packages/backend/convex/reports.ts`, deployed to `cheerful-herring-749` via `task-48243`) and `pf-composite-claim-aadhar/page.tsx`.
  - Live E2E (`bd2525e3-44e8-45bb-bb15-27b434b5abd9`, `1920×1080`): `All Employees` / `Selected Employees` validation & 15-employee picker, all 6 Options (3 checkboxes, `PF Withdrawal Amount`, 10-purpose Para 68 dropdown, `Report Output Type`), 15 `COMPOSITE CLAIM FORM (AADHAR)` cards (sections 1–9, 10-row Para 68 table, certifications, `Member's Signature`), `Download PDF (.pdf)`, and `Download Excel (.xlsx)` all passed (`0` console errors, `0` failed network requests out of 16).
- **PF #10 — PF - Form 19 - Employee PF Claim Form (`/en/admin/reports/pf-form-19`)**: **BROWSER E2E PASS (NOT ACCEPTED)**
  - Implemented `getPfForm19` (`packages/backend/convex/reports.ts`, deployed to `cheerful-herring-749` via `task-48155`) and `pf-form-19/page.tsx`.
  - Live E2E (`bd2525e3-44e8-45bb-bb15-27b434b5abd9`, `1920×1080`): `All Employees` / `Selected Employees` validation & 15-employee picker, `Address` & `Report Output Type` options, 15 `Form - 19 (UAN)` cards (uppercase employee names, items 1–6, declarations, `Signature of the Member`), `Download PDF (.pdf)`, and `Download Excel (.xlsx)` all passed (`0` console errors, `0` failed network requests out of 17).
- **PF #9 — PF - Form 12A - PF Monthly Statement of Consolidation paid V1 (`/en/admin/reports/pf-form-12a-v1`)**: **BROWSER E2E PASS (NOT ACCEPTED)**
  - Implemented `getPfForm12AV1` (`packages/backend/convex/reports.ts`, deployed to `cheerful-herring-749` via `task-48122`) and `pf-form-12a-v1/page.tsx`.
  - Live E2E (`bd2525e3-44e8-45bb-bb15-27b434b5abd9`, `1920×1080`): blank subscriber defaults auto-computed `Details of Subscribers` (`Net = 13`), all 5 Options fields, `Show Account No. 22`, side-by-side `Signature of the Employer (with office seal)`, `Generate Returns File` (`.txt`), `Download PDF (.pdf)`, and `Download Excel (.xlsx)` all passed (`0` console errors, `0` failed network requests out of 16).
- **PF #8 — PF - Form 12A - PF Monthly Statement of Consolidation paid (`/en/admin/reports/pf-form-12a`)**: **BROWSER E2E PASS (NOT ACCEPTED)**
  - Implemented `getPfForm12A` (`packages/backend/convex/reports.ts`, deployed to `cheerful-herring-749` via `task-48095`) and `pf-form-12a/page.tsx`.
  - Live E2E (`bd2525e3-44e8-45bb-bb15-27b434b5abd9`, `1920×1080`): all 16 Options fields, subscriber count calculation (`10 + 2 - 1 = 11`), `FORM 12-A (REVISED)` preview (`A/c 01`, `A/c 10`, `A/c 21`, `Show Account No. 22`), `Generate Returns File` (`.txt`), `Download PDF (.pdf)`, and `Download Excel (.xlsx)` all passed (`0` console errors, `0` failed network requests out of 16).
- **PF #7 — PF - Form 10 - Consolidated statement of members leaving PF (`/en/admin/reports/pf-form-10`)**: **BROWSER E2E PASS (NOT ACCEPTED)**
  - Implemented `getPfForm10` (`packages/backend/convex/reports.ts`, deployed to `cheerful-herring-749` via `task-48068`) and `pf-form-10/page.tsx`.
  - Live E2E (`bd2525e3-44e8-45bb-bb15-27b434b5abd9`, `1920×1080`): `Leaving between` / `To` required validation, `Sort Order` (5 options), `Options` (`Show Employee No in Remarks`, `Show UAN No in Account Column`, `Report Output Type`), `FORM 10` 7-column preview, `Generate Returns File` (`.txt`), `Download PDF (.pdf)`, and `Download Excel (.xlsx)` all passed (`0` console errors, `0` failed network requests out of 16).
- **PF #6 — PF - Form 10C - Employee Pension Scheme (`/en/admin/reports/pf-form-10c`)**: **BROWSER E2E PASS (NOT ACCEPTED)**
  - Implemented `getPfForm10c` (`packages/backend/convex/reports.ts`, deployed to `cheerful-herring-749` via `task-48011`) and `pf-form-10c/page.tsx`.
  - Live E2E (`bd2525e3-44e8-45bb-bb15-27b434b5abd9`, `1920×1080`): `All Employees` / `Selected Employees` validation, `Address` & `Report Output Type` options, 15 `Form - 10C (UAN)` cards, `Download PDF (.pdf)`, and `Download Excel (.xlsx)` all passed (`0` console errors, `0` failed network requests out of 14). Fixed `firstName` + `lastName` mapping in `getPfForm10c` and `pf-form-10c/page.tsx`; regression confirmed all 15 employee names render in both the picker and uppercase `Form - 10C (UAN)` cards.
- **PF #5 — PF - Combined Challan Report V1 (`/en/admin/reports/pf-combined-challan-v1`)**: **BROWSER E2E PASS (NOT ACCEPTED)**
  - Implemented `getPfCombinedChallanV1` (`packages/backend/convex/reports.ts`, deployed to `cheerful-herring-749` via `task-47986`) and `pf-combined-challan-v1/page.tsx`.
  - Live E2E (`bd2525e3-44e8-45bb-bb15-27b434b5abd9`, `1920×1080`): `PF Filing Location` required validation, all 6 Options checkboxes, 3 textboxes, 2 dropdowns, `PART-01` 7-row challan preview, `Download PDF (.pdf)`, and `Download Excel (.xlsx)` all passed (`0` console errors, `0` failed network requests out of 16).
- **PF #4 — PF - Combined Challan Report (`/en/admin/reports/pf-combined-challan`)**: **BROWSER E2E PASS (NOT ACCEPTED)**
  - Fixed `Payroll Month` required-field validation in `apps/app/src/app/[locale]/(admin)/admin/reports/pf-combined-challan/page.tsx`: clearing `Payroll Month` disables `Generate`, displays `Please select Payroll Month`, and blocks backend query / PDF / Excel exports.
  - Regression E2E (`bd2525e3-44e8-45bb-bb15-27b434b5abd9`, `1920×1080`): all 10 checks passed (`0` console errors, `0` failed network requests out of 14).

| Report | Gallery & Config | Backend | HTML Preview | PDF Export | Excel Export | E2E Status |
|---|---|---|---|---|---|---|
| **1. Payment Register** | `PASS` | `PASS` | `PASS` | `PASS` (`Payment Register.pdf`, 2.0 kB) | `N/A` (PDF only) | `PASS` |
| **2. Salary Statement - Monthly** | `PASS` (7/9 checkboxes) | `PASS` | `PASS` | `PASS` (`Salary Statement - Monthly.pdf`, 1.7 kB) | `PASS` (`.xlsx`; GreytHR `.xls` `BLOCKED` by S3) | `PASS` |
| **3. Payroll Reconciliation** | `INSPECTION COMPLETE` | `NOT TESTED` | `N/A` | `N/A` | `N/A` | `NOT INSPECTED` (IndiaPay) |
| **Remaining 178 Reports** | `NOT TESTED` | `NOT TESTED` | `N/A` | `N/A` | `N/A` | `NOT INSPECTED` |


### Latest Verification Update (2026-12-10)
- **Payment Register (/en/admin/reports/payment-register)**: **PASS** — Landscape 792x612 paginated %PDF-1.4 (Payment Register.pdf, 4.0 kB) with repeated headers, DEPARTMENT : WAGES, Page X of Y, GRAND TOTAL:, and gender headcount summary downloaded cleanly; 0 console errors.
- **Salary Statement - Monthly (/en/admin/reports/salary-statement)**: **PARTIAL** — 7 options (Show UAN Number, Show ESIC IP Number, Show Gender, Show Grade, Show Bank Name, Show PAN No, Hide Bank Acc No), HTML preview, PDF (1.7 kB), and Excel (.xlsx) verified with 0 console errors; 2 options (Include signatories at end of every page, Include Total PF, ESI and CTC summary section) still pending.
