"use client";

import { useState } from "react";
import { AdminPayrollShell } from "../_components/AdminPayrollShell";

export default function Form24QPage() {
  const [quarter, setQuarter] = useState("Q3 (Oct - Dec 2026)");
  return (
    <AdminPayrollShell title="Form 138 (Form 24Q)">
      <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4 text-xs">
        <div className="flex items-center gap-3">
          <span className="text-slate-500">Quarter:</span>
          <select
            value={quarter}
            onChange={(e) => setQuarter(e.target.value)}
            className="rounded border border-slate-300 px-2.5 py-1 outline-none"
          >
            <option value="Q1 (Apr - Jun 2026)">Q1 (Apr - Jun 2026)</option>
            <option value="Q2 (Jul - Sep 2026)">Q2 (Jul - Sep 2026)</option>
            <option value="Q3 (Oct - Dec 2026)">Q3 (Oct - Dec 2026)</option>
            <option value="Q4 (Jan - Mar 2027)">Q4 (Jan - Mar 2027)</option>
          </select>
        </div>
        <div className="rounded border border-slate-200 bg-slate-50 p-6 text-center text-slate-500">
          No Form 24Q challan or TDS filing records generated for {quarter}.
        </div>
      </div>
    </AdminPayrollShell>
  );
}
