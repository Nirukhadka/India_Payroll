"use client";

import { RecordsTable } from "../../../_hr-kit/records-table";
import { EmployeePage } from "../../_components/employee-ui";

const date = "date" as const;
const FIELDS = [
  { key: "name", label: "Name of Contract", required: true },
  { key: "code", label: "Contract Code" },
  { key: "company", label: "Company" },
  { key: "counterParty", label: "Counter Party", required: true },
  { key: "establishment", label: "Establishment" },
  { key: "natureOfWork", label: "Nature of Work" },
  { key: "start", label: "Start Date", type: date },
  { key: "end", label: "End Date", type: date },
  { key: "status", label: "Status", options: ["Active", "Inactive"] },
  { key: "required", label: "Emp Required", type: "number" as const },
];

export default function ContractDetailsPage() {
  return (
    <EmployeePage
      title="Contract Details"
      help={
        <p>
          This page allows you to add new firms to your organization.{" "}
          <b>Contract Details</b> page displays a list of firms associated on
          the contract with your organization.
        </p>
      }
    >
      <RecordsTable kind="employee.admin-ops.contract-details" fields={FIELDS} addLabel="Add Contract" minHeight={480} />
    </EmployeePage>
  );
}
