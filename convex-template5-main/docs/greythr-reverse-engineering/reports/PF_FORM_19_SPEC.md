# PF #10 — PF - Form 19 - Employee PF Claim Form (Specification)

- **Category:** `PF - Provident Fund` (#10 of 26)
- **GreytHR Report Name:** `PF - Form 19 - Employee PF Claim Form`
- **GreytHR Backend Key:** `form19`
- **Inspection Status:** `SPECIFICATION COMPLETE` (Read-only GreytHR inspection via `72cbb316-4890-4350-bc9d-0dd52ea94c2c`)

## 1. Configuration Fields & Validation
- **Employee Selection** (radio group):
  - `All Employees` (default checked)
  - `Selected Employees` (unchecked)
- **Action Buttons:** `Generate` (enabled by default), `Options`, `Cancel`

## 2. Options Panel (`form19/options/data`)
- **Address** (dropdown): Default `Permanent Address` (`Permanent Address`, `Present Address`, `Contact Address`)
- **Report Output Type** (dropdown): Default `PDF` (`HTML`, `PDF`, `Excel (.xls)`)

## 3. Output Structure (Per-Employee Form - 19 (UAN))
- **Headings:**
  - `Employees’ Provident Fund Scheme, 1952`
  - `Form - 19 (UAN)`
  - `(Applicable in cases where employee’s complete details in Form 11 (New), Aadhaar Number and Bank Accounts details are available on UAN Portal and UAN has been activated)`
- **Form Fields (Items 1–6):**
  - `Mobile Number`
  - `1. Universal Account Number (UAN)`
  - `2. Name (In capital letters)`
  - `3. Date of Leaving`
  - `4. Reason of Leaving Service`
  - `5. *Permanent Account Number (PAN)` / `Whether submitting Form 15G/15H, if applicable (YES/NO)` / `Please enclosed two copies of Form No. 15G/15H, if applicable` / `*Only in case of service less than 5 years`
  - `6. Full Postal Address`
- **Declarations & Signatory:**
  - `*I certify that I have gone through the data seeded in UAN Portal and found all data including Form No.11 (New), bank account details and Aadhar number.`
  - `* Please make payment in the bank account mentioned in the UAN portal. A cancelled cheque (containing member’s name, bank account number and IFS Code) is attached herewith.`
  - `Signature of the Member`
