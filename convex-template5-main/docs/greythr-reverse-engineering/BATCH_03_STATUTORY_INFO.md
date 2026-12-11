# Batch 03 — Step 3: Statutory Info (VERIFIED)

- **Route:** `/ngapp/employee/v2/admin/addemployee/v2/admin/addemployee/pfesi`
- **Fields:**
  1. `PAN Number` (`panNo`, text, `panValid`)
  2. `Include PF` (checkbox, checked by default)
  3. `Include ESI` (checkbox, unchecked by default)
  4. `Include LWF` (checkbox, unchecked by default)
  5. `PF Number` (`pfNumber`, conditional on `Include PF`, mask `AA/AAA/9999999/99*/9999999`)
  6. `ESI Number` (`esiNumber`, conditional on `Include ESI`)
  7. `UAN Number` (`uan`, conditional on `Include PF`, 12 digits `/^[0-9]*$/`)
  8. `PF Excess Contribution` (2 radios, conditional on `Include PF`: `Employee & Employer contribution - 12% with in wage ceiling (Max Rs.3000)` / `Employee contribution - 12% over and above wage ceiling (In excess to Rs.3000)`)
