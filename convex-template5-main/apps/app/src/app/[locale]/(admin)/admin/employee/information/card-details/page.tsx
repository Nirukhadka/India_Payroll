"use client";

import { RecordsTable } from "../../../_hr-kit/records-table";
import { EmployeeRecordPage } from "../../_components/employee-ui";

const FIELDS = [
  { key: "cardType", label: "Card Type", options: ["Access Card", "ID Card", "Fuel Card", "Corporate Credit Card", "Other"], required: true },
  { key: "cardNo", label: "Card No", required: true },
  { key: "issueDate", label: "Issue Date", type: "date" as const },
  { key: "expiryDate", label: "Expiry Date", type: "date" as const },
];

export default function CardDetailsPage() {
  return (
    <EmployeeRecordPage title="Card Details">
      {(e) => <RecordsTable kind="employee.information.card-details" employeeId={e._id} title="Card Details" fields={FIELDS} />}
    </EmployeeRecordPage>
  );
}
