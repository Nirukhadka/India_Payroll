# Batch 03 — Step 2: Employee Position (VERIFIED)

- **Route:** `/ngapp/employee/v2/admin/addemployee/v2/admin/addemployee/categories`
- **Fields (6 Select2 searchable dropdowns + inline `Add / Edit` button):**
  1. `Division` (`ttype_3`, optional)
  2. `Cost Center` (`ttype_5`, optional)
  3. `Grade` (`ttype_4`, optional)
  4. `Designation` (`ttype_6`, optional, 18 options)
  5. `Location` (`ttype_1`, **Required** — Next without Location returns `"Please select category value(s) for [Location]"`, 26 options)
  6. `Department` (`ttype_2`, optional, 7 options)
- **Navigation:** `Previous` (enabled), `Next` (enabled), `Cancel` (enabled).
