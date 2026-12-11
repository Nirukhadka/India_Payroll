"use client";

import { useState } from "react";
import {
  SettingsScreen,
  card,
  field,
  financialYears,
  inr,
  sectionLimits,
  td,
  th,
} from "../../_parity/ui";

export default function SectionMaxLimitPage() {
  const years = financialYears();
  const [fy, setFy] = useState(years[0]);
  const rows = fy === years[0] ? sectionLimits() : [];
  return (
    <SettingsScreen
      title="IT Section Max Limit"
      help={
        <>
          The <b>Income Tax-Section Limits</b> page enables you to set up the
          upper limits for each Section. These limits are used in the Chapter 6
          Deductions calculations in Income Tax.
        </>
      }
    >
      <div>
        <p className="mb-1 text-xs text-[#6B7A90]">Financial Year</p>
        <select
          value={fy}
          onChange={(e) => setFy(Number(e.target.value))}
          className={field}
        >
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </div>
      <div className={`${card} max-w-xl`}>
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={th}>Section</th>
              <th className={th}>Max Limit</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EEF0F4]">
            {rows.map((r) => (
              <tr key={`${fy}-${r.section}`}>
                <td className={`${td} text-right`}>{r.section}</td>
                <td className={`${td} text-right`}>{inr(r.limit)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <p className="py-10 text-center text-xs text-[#6B7A90]">
            No records to view
          </p>
        )}
      </div>
      <p className="text-[11px] text-[#6B7A90]">
        Limits applied by the payroll TDS engine for the current financial year.
      </p>
    </SettingsScreen>
  );
}
