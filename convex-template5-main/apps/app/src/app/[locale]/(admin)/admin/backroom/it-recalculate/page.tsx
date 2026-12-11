"use client";

import { useState } from "react";
import { HelpStrip } from "../../_hr-kit/hr-kit";
import { EmployeeCheckTable, UiOnlyAction, useToggleSet } from "../backroom-ui";

export default function RecalculateIncomeTaxPage() {
  const now = new Date();
  const fyStart = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
  const [year, setYear] = useState("");
  const [scope, setScope] = useState<"search" | "all" | "resigned">("search");
  const [filter, setFilter] = useState<"all" | "active" | "inactive">("all");
  const [employees, toggleEmployee] = useToggleSet();

  return (
    <>
      <HelpStrip>
        <p>This page allows you to recalculate employees Income tax.</p>
      </HelpStrip>
      <label className="flex items-center gap-4 text-xs text-slate-600">
        <span className="w-16">Income Tax Year</span>
        <select value={year} onChange={(e) => setYear(e.target.value)} className="w-40 rounded border border-[#CBD5E0] bg-white px-2 py-1">
          <option value="">--select--</option>
          {[fyStart, fyStart - 1].map((y) => (
            <option key={y} value={y}>
              Apr {y} - Mar {y + 1}
            </option>
          ))}
        </select>
      </label>
      <div className="flex items-center gap-4 text-xs">
        {(
          [
            ["search", "Search Employees"],
            ["all", "All Employees"],
            ["resigned", "All Resigned Employees"],
          ] as const
        ).map(([v, l]) => (
          <label key={v} className="flex items-center gap-1">
            <input type="radio" checked={scope === v} onChange={() => setScope(v)} /> {l}
          </label>
        ))}
        <div className="ml-auto flex items-center gap-2">
          <UiOnlyAction label="Recalculate" disabled={!year || (scope === "search" && employees.size === 0)} />
        </div>
      </div>
      {scope === "search" && (
        <>
          <label className="inline-flex items-center gap-1 rounded border border-[#CBD5E0] bg-white px-2 py-1 text-xs">
            Employee Filter:
            <select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} className="bg-transparent outline-none">
              <option value="all">All</option>
              <option value="active">All Current Employees</option>
              <option value="inactive">All Past Employees</option>
            </select>
          </label>
          <EmployeeCheckTable status={filter} selected={employees} onToggle={toggleEmployee} />
        </>
      )}
    </>
  );
}
