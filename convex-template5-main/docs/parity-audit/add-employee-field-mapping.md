# Add Employee — Field Mapping (GreytHR -> IndiaPay)

| Step | GreytHR Field | IndiaPay UI (`add-employee/page.tsx`) | Convex Arg (`api.employees.add`) | DB Field (`employees`) | Status |
|---|---|---|---|---|---|
| 1 | Employee No / Series | `employeeNumberSeries`, `employeeNo` | `employeeCode` | `employeeCode` | **MATCH** |
| 1 | Name | `firstName`, `lastName` | `firstName`, `lastName` | `firstName`, `lastName` | **MATCH** |
| 1 | Email / Mobile / DOB / Gender | `email`, `mobileNumber`, `dateOfBirth`, `gender` | `email`, `phone`, `dateOfBirth`, `gender` | `email`, `phone`, `dateOfBirth`, `gender` | **MATCH** |
| 1 | Date of Joining / Status | `dateOfJoining`, `status` | `joiningDate`, `status` | `joiningDate`, `status` | **MATCH** |
| 2 | Position (Dept, Desig, Div, Loc, Grade, Cost Center, Manager) | `department`, `designation`, `division`, `location`, `grade`, `costCenter`, `reportingManager` | `department`, `designation`, `division`, `location`, `grade`, `costCenter`, `reportingManagerId` | `department`, `designation`, `division`, `location`, `grade`, `costCenter`, `reportingManagerId` | **MATCH** |
| 3 | Statutory (PAN, Aadhaar, UAN, ESI, PF) | `pan`, `aadhaar`, `uan`, `esiNumber`, `isPfApplicable`, `isEsiApplicable` | `panNumber`, `aadhaarNumber`, `uanNumber`, `esiIpNumber`, `isPfMember` | `panNumber`, `aadhaarNumber`, `uanNumber`, `esiIpNumber`, `isPfMember` | **MATCH** |
| 4 | Payment Mode & Bank | `paymentMode`, `bankName`, `accountNumber`, `ifscCode` | `paymentMode`, `bankName`, `bankAccountNumber`, `ifscCode` | `paymentMode`, `bankName`, `bankAccountNumber`, `ifscCode` | **MATCH** |
