"use client";

import { useState } from "react";
import { RecordsTable } from "../../../_hr-kit/records-table";
import { useParityRecords } from "../../../payroll/_components/payroll-parity-ui";
import { EmployeePage } from "../../_components/employee-ui";

const KIND = "employee.setup.filters";
const FIELDS = [
  { key: "name", label: "Filter Name", required: true },
  { key: "status", label: "Employees", options: ["All Current Employees", "All Past Employees"], required: true },
  { key: "department", label: "Department" },
  { key: "location", label: "Location" },
  { key: "shared", label: "Shared", options: ["Yes", "No"] },
];

// Built-in greytHR employee filters (status based).
const FILTERS = ["All Current Employees", "All Past Employees"];

export default function EmployeeFilterPage() {
  const [term, setTerm] = useState("");
  const { rows } = useParityRecords<Record<string, string>>(KIND);
  const all = [
    ...FILTERS.map((name) => ({ name, shared: true })),
    ...(rows ?? []).map((r) => ({ name: r.data.name ?? "", shared: r.data.shared !== "No" })),
  ];
  const shown = all.filter((f) =>
    f.name.toLowerCase().includes(term.trim().toLowerCase()),
  );
  return (
    <EmployeePage
      title="Employee Filter"
      help={
        <p>
          The <b>Employee Filter</b> page is a quick way to shortlist or group a
          set of employees. Click <b>Add Filter</b> to create a new filter. A{" "}
          <b>Shared</b> tag indicates that the filter is visible to other users
          of the application.
        </p>
      }
    >
      <div className="max-w-4xl space-y-2">
        <div className="flex items-center justify-between">
          <input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Search Filters"
            className="w-56 rounded border border-[#CFD7E3] bg-white px-2 py-1 text-xs outline-none"
          />
        </div>
        <div className="divide-y divide-[#E4E7EC] rounded border border-[#E4E7EC] bg-white">
          {shown.map((f, i) => (
            <div
              key={`${f.name}-${i}`}
              className="flex items-center justify-between px-3 py-3"
            >
              <span className="text-[13px] font-semibold text-[#394657]">
                {f.name}
              </span>
              {f.shared && (
                <span className="rounded bg-[#3B82C4] px-1.5 py-0.5 text-[10px] text-white">
                  Shared
                </span>
              )}
            </div>
          ))}
        </div>
        <p className="text-[11px] text-[#6B7A90]">
          Showing {shown.length} of {all.length}
        </p>
        <RecordsTable kind={KIND} fields={FIELDS} addLabel="+ Add Filter" />
      </div>
    </EmployeePage>
  );
}
