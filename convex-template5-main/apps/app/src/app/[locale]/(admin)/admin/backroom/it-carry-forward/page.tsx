"use client";

import { useState } from "react";
import { HelpStrip } from "../../_hr-kit/hr-kit";
import { EmployeeCheckTable, UiOnlyAction, useToggleSet } from "../backroom-ui";

const SECTIONS = ["Chapter 6", "Rent Paid", "Other Income", "Employee Tax Regime", "Previous Employment", "TCS/TDS Deduction"];

export default function ItCarryForwardPage() {
  const [sections, toggleSection] = useToggleSet();
  const [scope, setScope] = useState<"all" | "selected">("selected");
  const [filter, setFilter] = useState<"all" | "active" | "inactive">("all");
  const [employees, toggleEmployee] = useToggleSet();
  const ready = sections.size > 0 && (scope === "all" || employees.size > 0);

  return (
    <>
      <HelpStrip>
        <p>
          The <b>IT Carry Foward</b> page helps you to Clear or Carry Forward employees&apos; IT Declaration.
        </p>
      </HelpStrip>
      <div className="flex flex-wrap items-center gap-4 text-xs">
        {SECTIONS.map((s) => (
          <label key={s} className="flex items-center gap-1">
            <input type="checkbox" checked={sections.has(s)} onChange={() => toggleSection(s)} /> {s}
          </label>
        ))}
        <div className="ml-auto flex items-center gap-2">
          <UiOnlyAction label="Carry Forward" disabled={!ready} />
          <UiOnlyAction label="Clear IT Declaration" disabled={!ready} />
        </div>
      </div>
      <div className="flex gap-4 text-xs">
        {(["all", "selected"] as const).map((s) => (
          <label key={s} className="flex items-center gap-1">
            <input type="radio" checked={scope === s} onChange={() => setScope(s)} />
            {s === "all" ? "All employees" : "Selected employees"}
          </label>
        ))}
      </div>
      {scope === "selected" && (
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
