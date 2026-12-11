"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import { AdminPayrollShell } from "../_components/AdminPayrollShell";

export default function PayrollReleasePage() {
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;
  const employees = useQuery(
    api.employees.list,
    workspaceId ? { workspaceId } : "skip",
  );
  const [status, setStatus] = useState("Unlocked");

  return (
    <AdminPayrollShell title="Payroll Release">
      <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-slate-500">Status:</span>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="rounded border border-slate-300 px-2.5 py-1 outline-none"
            >
              <option value="Unlocked">Unlocked</option>
              <option value="Locked">Locked</option>
            </select>
          </div>
          <button
            type="button"
            onClick={() => toast.success("Payroll release state updated.")}
            className="rounded bg-[#3557CA] px-3 py-1.5 font-semibold text-white hover:bg-[#2a46a8] cursor-pointer"
          >
            Lock All
          </button>
        </div>

        <table className="w-full text-left border-t border-slate-200">
          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
            <tr>
              <th className="px-3 py-2">Employee No</th>
              <th className="px-3 py-2">Name</th>
              <th className="px-3 py-2">Payroll Locked</th>
              <th className="px-3 py-2">Payroll Released</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(employees ?? []).map((emp) => (
              <tr key={emp._id}>
                <td className="px-3 py-2">{emp.employeeIdNumber ?? emp._id.slice(-6).toUpperCase()}</td>
                <td className="px-3 py-2 font-medium">{emp.firstName} {emp.lastName}</td>
                <td className="px-3 py-2">{status === "Locked" ? "Yes" : "No"}</td>
                <td className="px-3 py-2">Yes</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="text-slate-500">Total Items: {employees?.length ?? 0}</div>
      </div>
    </AdminPayrollShell>
  );
}
