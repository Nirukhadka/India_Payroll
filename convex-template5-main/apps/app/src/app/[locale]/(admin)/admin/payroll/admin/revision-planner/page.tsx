"use client";

import { toast } from "sonner";
import { AdminPayrollShell } from "../_components/AdminPayrollShell";

export default function RevisionPlannerPage() {
  return (
    <AdminPayrollShell title="Revision Planner">
      <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-4 text-xs">
        <div className="flex items-center justify-between">
          <div>
            <div className="font-semibold text-slate-900">Salary Revision Planner</div>
            <p className="text-slate-500 mt-0.5">
              Model compensation increments and budget impact across departments.
            </p>
          </div>
          <button
            type="button"
            onClick={() => toast.info("Revision analysis workspace ready.")}
            className="rounded bg-[#3557CA] px-3.5 py-1.5 font-semibold text-white hover:bg-[#2a46a8] cursor-pointer"
          >
            Create new analysis
          </button>
        </div>
        <div className="rounded border border-slate-200 bg-slate-50 p-8 text-center text-slate-500">
          No revision analyses created yet.
        </div>
      </div>
    </AdminPayrollShell>
  );
}
