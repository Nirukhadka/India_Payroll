# Batch 03 — Step 4: Payment Mode (VERIFIED)

- **Route:** `/ngapp/employee/v2/admin/addemployee/v2/admin/addemployee/paymentmode`
- **Payment Type options:** `---Select---`, `Cash`, `Bank Transfer`, `Cheque`, `Demand Draft`.
- **Conditional fields:**
  - `Cash` / `Cheque`: none.
  - `Bank Transfer`: `Bank Name` (Select2 + edit, 1,518 banks), `Bank Branch` (Select2 + edit), `Account Number` (`bankAccNo`).
  - `Demand Draft`: `Bank Name`, `Bank Branch`, `DD Payable At` (`ddPayableAt`).
- **Footer:** `Previous`, `Next` (disabled), `Submit` (primary, enabled), `Cancel` (returns to `/ngapp/employee/main/overview`).
