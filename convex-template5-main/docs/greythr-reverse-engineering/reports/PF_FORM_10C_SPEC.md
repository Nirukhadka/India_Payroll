# PF #6 — PF - Form 10C - Employee Pension Scheme (Specification)

- **Category:** `PF - Provident Fund` (#6 of 26)
- **GreytHR Report Name:** `PF - Form 10C - Employee Pension Scheme`
- **GreytHR Backend Key:** `form10c`
- **Inspection Status:** `SPECIFICATION COMPLETE` (Read-only GreytHR inspection via `72cbb316-4890-4350-bc9d-0dd52ea94c2c`)

## 1. Configuration Fields & Validation
- **Employee Selection** (radio group):
  - `All Employees` (default checked)
  - `Selected Employees` (unchecked)
- **Buttons:** `Generate`, `Options`, `Cancel`

## 2. Options Panel (`form10c/options/data`)
- **Address** (dropdown): Default `Permanent Address` (`Permanent Address`, `Present Address`, `Contact Address`)
- **Report Output Type** (dropdown): Default `PDF` (`HTML`, `PDF`, `Excel (.xls)`)

## 3. Output Structure (Per-Employee Form - 10C (UAN))
- **Headings:**
  - `Employees’ Provident Fund Scheme, 1952`
  - `Form - 10C (UAN)`
  - `(Applicable in cases where employee’s complete details in Form 11 (New), Aadhaar Number and Bank Accounts details are available on UAN Portal and UAN has been activated)`
  - `(To be filled only if Withdrawal Benefit is applied for)`
- **Form Fields:**
  - `Mobile Number`
  - `1. Universal Account Number (UAN)`
  - `2. Name (In Capital Letters)`
  - `3. Date of Joining`
  - `4. Date of Leaving`
  - `5. Full Postal Address` (`Pincode:`)
- **Certification & Signatory:**
  - `*I certify that I have gone through the data seeded in UAN Portal and found all data including Form No.11 (New), bank account details and Aadhar number.`
  - `*Please make payment in the bank account mentioned in the UAN portal. A cancelled cheque (containing member’s name, bank account number and IFS Code) is attached herewith.`
  - `Signature of the Member`
