"use client";

import { RecordsTable } from "../../../_hr-kit/records-table";
import { EmployeeRecordPage } from "../../_components/employee-ui";

const date = "date" as const;
const PASSPORT = [
  { key: "number", label: "Passport No", required: true },
  { key: "country", label: "Country of Issue" },
  { key: "place", label: "Place of Issue" },
  { key: "issueDate", label: "Issue Date", type: date },
  { key: "expiryDate", label: "Expiry Date", type: date },
];
const VISA = [
  { key: "number", label: "Visa No", required: true },
  { key: "country", label: "Country" },
  { key: "visaType", label: "Visa Type" },
  { key: "issueDate", label: "Issue Date", type: date },
  { key: "expiryDate", label: "Expiry Date", type: date },
];

export default function PassportVisaPage() {
  return (
    <EmployeeRecordPage
      title="Passport & Visa"
      help={
        <p>
          The <b>Passport &amp; Visa</b> page stores the{" "}
          <b>Passport &amp; Visa</b> information of employees. You can also{" "}
          <b>View and Update</b> the information here.
        </p>
      }
    >
      {(e) => (
        <>
          <RecordsTable kind="employee.information.passport" employeeId={e._id} title="Passport" fields={PASSPORT} />
          <RecordsTable kind="employee.information.visa" employeeId={e._id} title="Visa" fields={VISA} />
        </>
      )}
    </EmployeeRecordPage>
  );
}
