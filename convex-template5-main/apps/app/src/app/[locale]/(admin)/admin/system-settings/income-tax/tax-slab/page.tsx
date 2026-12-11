"use client";

import { useState } from "react";
import {
  SettingsScreen,
  card,
  field,
  financialYears,
  inr,
  taxSlabs,
  td,
  th,
} from "../../_parity/ui";

export default function TaxSlabPage() {
  const years = financialYears();
  const [fy, setFy] = useState(years[0]);
  const [regime, setRegime] = useState<"old" | "new">("new");
  // The TDS engine only carries the current FY's slabs.
  const slabs = fy === years[0] ? taxSlabs(regime) : null;
  const tab = (r: "old" | "new", label: string) => (
    <button
      type="button"
      onClick={() => setRegime(r)}
      className={`rounded px-3 py-1.5 text-xs ${regime === r ? "bg-[#3B5BDB] text-white" : "border border-[#3B5BDB] text-[#3B5BDB]"}`}
    >
      {label}
    </button>
  );
  return (
    <SettingsScreen
      title="Tax Slab"
      help={
        <>
          The <b>Income Tax Slabs</b> page enables you to define the tax slabs
          for Income Tax calculation in India. You can also view the tax slab
          for the current and past Financial Years.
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
      <div className="flex justify-center gap-2">
        {tab("old", "Old Regime")}
        {tab("new", "New Regime")}
      </div>
      <div className={`${card} overflow-x-auto`}>
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={th}>Min Limit</th>
              <th className={th}>Max Limit</th>
              <th className={th}>Tax Rate</th>
              <th className={th}>Surcharge Rate</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EEF0F4]">
            {slabs?.rows.map((s) => (
              <tr key={s.min}>
                <td className={td}>{inr(s.min)}</td>
                <td className={td}>
                  {s.max === null ? "and above" : inr(s.max)}
                </td>
                <td className={td}>{s.rate.toFixed(2)}</td>
                <td className={td}>0.00</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!slabs && (
          <p className="py-14 text-center text-xs text-[#6B7A90]">
            No records to view
          </p>
        )}
      </div>
      {slabs && (
        <p className="text-[11px] text-[#6B7A90]">
          Standard deduction ₹{inr(slabs.standardDeduction)} · Health &amp;
          Education Cess {slabs.cessRate}% · Surcharge applies on income above
          ₹50 lakh.
        </p>
      )}
    </SettingsScreen>
  );
}
