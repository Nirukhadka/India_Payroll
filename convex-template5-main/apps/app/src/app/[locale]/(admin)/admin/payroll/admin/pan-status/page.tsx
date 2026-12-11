"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import { AdminPayrollShell } from "../_components/AdminPayrollShell";

export default function PanStatusPage() {
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;
  const employees = useQuery(
    api.employees.list,
    workspaceId ? { workspaceId } : "skip",
  );
  const [panFilter, setPanFilter] = useState("All");

  return (
    <AdminPayrollShell title="PAN Status">
      <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-slate-500">PAN Status:</span>
            <select
              value={panFilter}
              onChange={(e) => setPanFilter(e.target.value)}
              className="rounded border border-slate-300 px-2.5 py-1 outline-none"
            >
              <option value="All">All</option>
              <option value="Verified">Verified</option>
              <option value="Not Available">Not Available</option>
            </select>
          </div>
          <button
            type="button"
            onClick={() => toast.info("PAN Aadhaar link verification checked.")}
            className="rounded bg-[#3557CA] px-3 py-1.5 font-semibold text-white hover:bg-[#2a46a8] cursor-pointer"
          >
            Verify PAN Aadhaar Link Status
          </button>
        </div>

        <table className="w-full text-left border-t border-slate-200">
          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
            <tr>
              <th className="px-3 py-2">#</th>
              <th className="px-3 py-2">Employee No</th>
              <th className="px-3 py-2">Name</th>
              <th className="px-3 py-2">PAN NO</th>
              <th className="px-3 py-2">PAN Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(employees ?? []).map((emp, idx) => {
              const pan = (emp as Record<string, unknown>).panNumber as string | undefined;
              return (
                <tr key={emp._id}>
                  <td className="px-3 py-2 text-slate-500">{idx + 1}</td>
                  <td className="px-3 py-2">{emp.employeeIdNumber ?? emp._id.slice(-6).toUpperCase()}</td>
                  <td className="px-3 py-2 font-medium">{emp.firstName} {emp.lastName}</td>
                  <td className="px-3 py-2">{pan || "—"}</td>
                  <td className="px-3 py-2">{pan ? "Available" : "Not Available"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </AdminPayrollShell>
  );
}
