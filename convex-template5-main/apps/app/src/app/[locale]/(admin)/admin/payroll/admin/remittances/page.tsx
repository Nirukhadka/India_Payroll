"use client";

import { ChevronDown, ChevronRight } from "lucide-react";
import { useState } from "react";
import { AdminPayrollShell } from "../_components/AdminPayrollShell";

const SECTIONS = [
  "ESI Details",
  "PF Details",
  "Prof. Tax Details",
  "LWF Details",
];

export default function RemittancesPage() {
  const [openSection, setOpenSection] = useState<string | null>("PF Details");
  return (
    <AdminPayrollShell title="Remittances">
      <div className="space-y-2.5 text-xs">
        {SECTIONS.map((sec) => {
          const isOpen = openSection === sec;
          return (
            <div
              key={sec}
              className="rounded-lg border border-slate-200 bg-white shadow-2xs"
            >
              <button
                type="button"
                onClick={() => setOpenSection(isOpen ? null : sec)}
                className="flex w-full items-center justify-between px-4 py-3 text-left font-semibold text-slate-800 cursor-pointer hover:bg-slate-50"
              >
                <span>{sec}</span>
                {isOpen ? (
                  <ChevronDown className="h-4 w-4 text-slate-400" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                )}
              </button>
              {isOpen && (
                <div className="border-t border-slate-100 px-4 py-4 text-slate-500">
                  No challan remittance entries recorded for {sec} in the current period.
                </div>
              )}
            </div>
          );
        })}
      </div>
    </AdminPayrollShell>
  );
}
