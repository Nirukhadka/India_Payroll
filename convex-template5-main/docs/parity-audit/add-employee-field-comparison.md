# Add Employee — 4-Step Field-by-Field Comparison (GreytHR vs IndiaPay)

## Step 1 — Basic Information
| GreytHR Field | IndiaPay (`AddEmployeeFormData`) | Status |
| :--- | :--- | :--- |
| `Employee Number Series` (`Manual Entry`, `Permanent Employees`, `Temporary Employees`) | `employeeNumberSeries` | `PARTIAL MATCH` |
| `Employee No` | `employeeNo` | `VERIFIED MATCH` |
| `Name` (single field) | `firstName` + `lastName` | `MISMATCH` |
| `Date Of Birth` | `dateOfBirth` | `VERIFIED MATCH` |
| `Aadhaar Number` | `aadhaar` (currently in Step 3) | `MISMATCH` (step placement) |
| `Gender` (`Male`, `Female`, `Others`) | `gender` | `VERIFIED MATCH` |
| `Reporting Manager` | `reportingManager` (currently in Step 2) | `MISMATCH` (step placement) |
| `Status` (`Confirmed`, `Consultant`, `Probation`) | `status` (`active` / `inactive`) | `MISMATCH` (options) |
| `Date Of Joining` | `dateOfJoining` | `VERIFIED MATCH` |
| `Referred By` | Missing | `MISSING` |
| `Allow the employee to fill in their information` | Missing | `MISSING` |
| `Probation Period` (`Days`) | Missing | `MISSING` |
| `Confirmation Date` | Missing | `MISSING` |
| `Email` | `email` | `VERIFIED MATCH` |
| `Mobile Number` | `mobileNumber` | `VERIFIED MATCH` |
| `Emergency Contact Name` / `Number` | Missing | `MISSING` |
| `Father's name` / `Spouse Name` | Missing | `MISSING` |

## Step 2 — Employee Position
- GreytHR: `Division`, `Cost Center`, `Grade`, `Designation`, `Location`, `Department`.
- IndiaPay: Has all 6 (`division`, `costCenter`, `grade`, `designation`, `location`, `department`) plus `legalEntity`, `reportingManager`, `employmentType`.

## Step 3 — Statutory Info
- GreytHR: `PAN Number`, `Include PF`, `PF Number`, `UAN Number`, `Include ESI`, `ESI Number`, `Include LWF`, `PF Excess Contribution` (2 radio options).
- IndiaPay: Has `pan`, `aadhaar`, `uan`, `esiNumber`, `isPfApplicable`, `isEsiApplicable`, `taxRegime`. Missing `PF Number`, `Include LWF`, `PF Excess Contribution`.

## Step 4 — Payment Mode
- GreytHR: `Cash`, `Bank Transfer`, `Cheque`, `Demand Draft`.
- IndiaPay: Has `Bank Transfer`, `Cash`, `Cheque`. Missing `Demand Draft`.
