"use client";

import { fmtDate } from "../../../payroll/_components/payroll-parity-ui";
import { EmployeeRecordPage } from "../../_components/employee-ui";

function PositionCard({
  title,
  value,
  since,
}: {
  title: string;
  value?: string;
  since?: string;
}) {
  return (
    <div className="min-h-24 rounded border border-[#E4E7EC] bg-white p-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-[#394657]">{title}</span>
        <button
          type="button"
          className="rounded border border-[#3B5BDB] px-2.5 py-0.5 text-[11px] text-[#3B5BDB] hover:bg-[#EEF2FF]"
        >
          Add
        </button>
      </div>
      {value && (
        <div className="mt-4 text-xs">
          <p className="text-[#0D9488]">{value}</p>
          {since && (
            <p className="mt-0.5 text-[11px] text-[#6B7A90]">
              {fmtDate(since)}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default function PositionHistoryPage() {
  return (
    <EmployeeRecordPage
      title="Position History"
      help={
        <p>
          The <b>Position History</b> page displays the complete history of all
          changes and career progression of an employee. You can also{" "}
          <b>Edit</b> various position attributes of an employee, such as{" "}
          <b>Designation</b>, <b>Department</b>, <b>Grade</b>, <b>Location</b>,
          etc., on this page.
        </p>
      }
    >
      {(e) => (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <PositionCard title="Division" />
          <PositionCard title="Cost Center" />
          <PositionCard title="Grade" />
          <PositionCard
            title="Designation"
            value={e.designation}
            since={e.joiningDate}
          />
          <PositionCard title="Location" />
          <PositionCard
            title="Department"
            value={e.department}
            since={e.joiningDate}
          />
        </div>
      )}
    </EmployeeRecordPage>
  );
}
