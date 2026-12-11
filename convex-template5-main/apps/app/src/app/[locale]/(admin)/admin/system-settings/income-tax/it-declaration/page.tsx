"use client";

import { useState } from "react";
import {
  LocalSave,
  useConfig,
  SettingsScreen,
  card,
  field,
  financialYears,
  inr,
  sectionLimits,
  td,
  th,
} from "../../_parity/ui";

// Declaration items employees fill in (declarations.ts / schema itDeclarations).
const ITEMS: { d: string; s: string; cat: string; cap?: string }[] = [
  { d: "House Rent Paid", s: "10(13A)", cat: "HRA" },
  {
    d: "Interest On Housing Loan (Self Occupied)",
    s: "24(b)",
    cat: "Income",
    cap: "24(b)",
  },
  { d: "Section 80C Investments", s: "80C", cat: "Deduction", cap: "80C" },
  { d: "Medical Insurance Premium", s: "80D", cat: "Deduction", cap: "80D" },
  {
    d: "Additional NPS Contribution",
    s: "80CCD1(B)",
    cat: "Deduction",
    cap: "80CCD1(B)",
  },
  { d: "Interest On Education Loan", s: "80E", cat: "Deduction" },
  { d: "Donations", s: "80G", cat: "Deduction" },
  { d: "Other Chapter VI-A Deductions", s: "", cat: "Deduction" },
  { d: "Previous Employment Income", s: "", cat: "Previous Employment" },
  { d: "Previous Employment TDS", s: "", cat: "Previous Employment" },
];

export default function ItDeclarationMasterPage() {
  const years = financialYears();
  const [cat, setCat] = useState("All");
  const hidden = useConfig<Record<string, boolean>>(
    "settings.income-tax.it-declaration",
    {},
  );
  const caps = Object.fromEntries(
    sectionLimits().map((l) => [l.section, l.limit]),
  );
  const rows = ITEMS.filter((i) => cat === "All" || i.cat === cat);
  return (
    <SettingsScreen
      title="IT Declaration"
      help={
        <>
          The <b>IT Declaration</b> page enables you to manage all the
          declaration items that appear in the Income Tax Declaration screen.
        </>
      }
    >
      <div className="flex gap-6">
        <div>
          <p className="mb-1 text-xs text-[#6B7A90]">Financial Year</p>
          <select className={field}>
            {years.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </div>
        <div>
          <p className="mb-1 text-xs text-[#6B7A90]">Category</p>
          <select
            value={cat}
            onChange={(e) => setCat(e.target.value)}
            className={`${field} w-48`}
          >
            <option value="All">----All----</option>
            {[...new Set(ITEMS.map((i) => i.cat))].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>
      <div className={`${card} overflow-x-auto`}>
        <table className="w-full border-collapse">
          <thead>
            <tr>
              {[
                "Description",
                "Section",
                "MaxLimit",
                "Sort Order",
                "Visible",
                "Consider As",
              ].map((c) => (
                <th key={c} className={th}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EEF0F4]">
            {rows.map((r, i) => (
              <tr key={r.d}>
                <td className={td}>{r.d}</td>
                <td className={td}>{r.s}</td>
                <td className={`${td} text-right`}>
                  {r.cap ? inr(caps[r.cap] ?? 0) : "No limit"}
                </td>
                <td className={`${td} text-right`}>{i + 1}</td>
                <td className={td}>
                  <input
                    type="checkbox"
                    checked={!hidden.value[r.d]}
                    onChange={(e) =>
                      hidden.set({ ...hidden.value, [r.d]: !e.target.checked })
                    }
                    className="accent-[#3B5BDB]"
                  />
                </td>
                <td className={td}>{r.cat}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="text-center">
        <LocalSave onSave={() => hidden.save()} />
      </div>
    </SettingsScreen>
  );
}
