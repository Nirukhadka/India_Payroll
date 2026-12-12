# Page 2 QA Report — Employee Profile

- **IndiaPay Route**: `/en/admin/employee/information/profile`
- **GreytHR Reference**: `https://victorchasex.greythr.com/nx/employee/info`
- **Modified File**: `apps/app/src/app/[locale]/(admin)/admin/employee/information/profile/page.tsx`

## Build & TypeScript
- `packages/backend` `tsc -p convex/tsconfig.json --noEmit`: **PASS** (0 errors)
- `apps/app` `tsc --noEmit`: **PASS** (0 errors)
- `apps/app` `bun run build`: **PASS** (945 static pages generated)

## E2E Verification Results
- **Employee Selector**: **PASS** (15 employees loaded; switched between `Synthetic Alpha (SYNTH-A-001)` and `Synthetic Beta (SYNTH-B-002)`)
- **All 5 Profile Tabs** (`personal`, `employment`, `contact`, `statutory`, `banking`): **PASS**
- **Edit Modal Prefill**: **PASS** (`{"origFirst":"Synthetic","origLast":"Alpha","origDept":"Technology"}`)
- **Edit Required-Field Validation**: **PASS** (`"First Name and Last Name are required."` displayed when `firstName` or `lastName` is empty)
- **Edit Save, Success Banner & Restore**: **PASS** (updated `department` to `QA-Temp`, verified `"Employee profile updated successfully."`, restored `Technology`, and verified restoration)
- **Employee-Switch Reset**: **PASS** (`Success banner cleared on employee switch: true`)
- **Screenshots**: **PASS** (`greythr_page2.png`, `indiapay_page2.png`, `indiapay_page2_updated.png`, `indiapay_page2_edit_success.png`)
- **Duplicate Submission (`isSaving`)**: **PASS** (`Saving...` button visible and `disabled: true` while mutation is pending, followed by `"Employee profile updated successfully."`)
- **Loading State (`Loader2`) & Empty State (`employees.length === 0`)**: **NOT VERIFIED** in live E2E (Convex uses WebSocket queries; simulating empty/undefined in the live populated workspace without deleting real employees or modifying app code is not supported)
