"use client";

import { RecordsTable } from "../../../_hr-kit/records-table";
import { EmployeeRecordPage } from "../../_components/employee-ui";

const FIELDS = [
  { key: "type", label: "Registration Type", required: true },
  { key: "number", label: "Registration No", required: true },
  { key: "issueDate", label: "Issue Date", type: "date" as const },
  { key: "expiryDate", label: "Expiry Date", type: "date" as const },
];

export default function RegistrationDetailsPage() {
  return (
    <EmployeeRecordPage title="Registration Details">
      {(e) => (
        <RecordsTable
          kind="employee.information.registration"
          employeeId={e._id}
          title="Registration Details"
          fields={FIELDS}
        />
      )}
    </EmployeeRecordPage>
  );
}
