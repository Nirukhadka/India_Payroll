"use client";

import { RecordsTable } from "../../../_hr-kit/records-table";
import { useParityConfig } from "../../../payroll/_components/payroll-parity-ui";
import { EmployeePage } from "../../_components/employee-ui";

const FIELDS = [
  { key: "name", label: "Segment Name", required: true },
  { key: "status", label: "Employees", options: ["All Employees", "All Current Employees", "All Past Employees"], required: true },
  { key: "department", label: "Department" },
  { key: "location", label: "Location" },
  { key: "description", label: "Description" },
];

export default function EmployeeSegmentPage() {
  const retain = useParityConfig("employee.setup.segments.retain", false);
  return (
    <EmployeePage
      title="Employee Segment"
      help={
        <p>
          From the <b>Employee Segment</b> page, you can create new segments and
          manage the existing segments. Click{" "}
          <b>+ Create New Employee Segment</b> to create a new employee segment.
        </p>
      }
    >
      <label className="flex items-center gap-2 text-xs text-[#394657]">
        <input type="checkbox" checked={retain.value} onChange={(e) => retain.save(e.target.checked)} />
        Retain the employee segment selection across logins
      </label>
      <RecordsTable kind="employee.setup.segments" fields={FIELDS} addLabel="+ Create New Employee Segment" />
    </EmployeePage>
  );
}
