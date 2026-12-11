"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import { AdminPayrollShell } from "../_components/AdminPayrollShell";

export default function EmployeeItDeclarationPage() {
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;
  const employees = useQuery(
    api.employees.list,
    workspaceId ? { workspaceId } : "skip",
  );
  const [tab, setTab] = useState<"release" | "consider">("release");
  const [statusFilter, setStatusFilter] = useState("LOCKED");

  return (
    <AdminPayrollShell title="Employee IT Declaration">
      <div className="flex gap-6 border-b border-slate-200 text-xs font-semibold">
        <button
          type="button"
          onClick={() => setTab("release")}
          className={`pb-2 border-b-2 cursor-pointer ${
            tab === "release"
              ? "border-[#3557CA] text-[#3557CA]"
              : "border-transparent text-slate-500"
          }`}
        >
          Release / Lock
        </button>
        <button
          type="button"
          onClick={() => setTab("consider")}
          className={`pb-2 border-b-2 cursor-pointer ${
            tab === "consider"
              ? "border-[#3557CA] text-[#3557CA]"
              : "border-transparent text-slate-500"
          }`}
        >
          Consider Declarations
        </button>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-slate-500">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded border border-slate-300 px-2.5 py-1 outline-none"
            >
              <option value="LOCKED">LOCKED</option>
              <option value="UNLOCKED">UNLOCKED</option>
            </select>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => toast.info("Reminder queued for selected employees.")}
              className="rounded border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Send Reminder
            </button>
            <button
              type="button"
              onClick={() => toast.success("Updated IT Declaration lock state.")}
              className="rounded bg-[#3557CA] px-3 py-1.5 font-semibold text-white hover:bg-[#2a46a8] cursor-pointer"
            >
              Lock All
            </button>
          </div>
        </div>

        <table className="w-full text-left border-t border-slate-200">
          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
            <tr>
              <th className="px-3 py-2">Employee No</th>
              <th className="px-3 py-2">Name</th>
              <th className="px-3 py-2">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(employees ?? []).map((emp) => (
              <tr key={emp._id}>
                <td className="px-3 py-2">{emp.employeeIdNumber ?? emp._id.slice(-6).toUpperCase()}</td>
                <td className="px-3 py-2 font-medium">{emp.firstName} {emp.lastName}</td>
                <td className="px-3 py-2">{statusFilter}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminPayrollShell>
  );
}
