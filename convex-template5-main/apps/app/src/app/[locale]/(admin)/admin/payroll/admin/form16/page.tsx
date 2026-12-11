"use client";

import { useState } from "react";
import { toast } from "sonner";
import { AdminPayrollShell } from "../_components/AdminPayrollShell";

export default function Form16Page() {
  const [fy, setFy] = useState("2026 - 2027");
  return (
    <AdminPayrollShell title="Form16">
      <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4 text-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-slate-500">Financial Year:</span>
            <select
              value={fy}
              onChange={(e) => setFy(e.target.value)}
              className="rounded border border-slate-300 px-2.5 py-1 outline-none"
            >
              <option value="2026 - 2027">2026 - 2027</option>
              <option value="2025 - 2026">2025 - 2026</option>
            </select>
          </div>
          <button
            type="button"
            onClick={() => toast.info("Form 16 settings are up to date.")}
            className="rounded border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Settings
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded border border-slate-200 p-4 space-y-1">
            <div className="font-semibold text-slate-800">Publish Form 16 — To Portal</div>
            <div className="text-slate-500">0 Pending | 0 Published</div>
          </div>
          <div className="rounded border border-slate-200 p-4 space-y-1">
            <div className="font-semibold text-slate-800">Publish Form 16 — Via Email</div>
            <div className="text-slate-500">0 Pending | 0 Emailed</div>
          </div>
        </div>
      </div>
    </AdminPayrollShell>
  );
}
