"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { toast } from "sonner";
import { AdminPayrollShell } from "../_components/AdminPayrollShell";

export default function PoiOverviewPage() {
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;
  const employees = useQuery(
    api.employees.list,
    workspaceId ? { workspaceId } : "skip",
  );

  return (
    <AdminPayrollShell title="POI Overview">
      <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-4 text-xs">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: "Yet to be released", count: employees?.length ?? 0 },
            { label: "Released", count: 0 },
            { label: "Pending for Review", count: 0 },
            { label: "Pending for Payroll", count: 0 },
            { label: "Considered for Payroll", count: 0 },
          ].map((tile) => (
            <div key={tile.label} className="rounded border border-slate-200 p-3">
              <div className="text-slate-500 text-[11px]">{tile.label}</div>
              <div className="text-base font-bold text-slate-900 mt-1">{tile.count}</div>
            </div>
          ))}
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => toast.success("POI Overview released.")}
            className="rounded bg-[#3557CA] px-3.5 py-1.5 font-semibold text-white hover:bg-[#2a46a8] cursor-pointer"
          >
            Release
          </button>
        </div>
      </div>
    </AdminPayrollShell>
  );
}
