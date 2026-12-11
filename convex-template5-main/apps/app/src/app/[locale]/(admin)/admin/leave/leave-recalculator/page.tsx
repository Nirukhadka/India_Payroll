"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { Loader2, RefreshCw } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { WorkforceHeader } from "../workforce-header";

export default function LeaveRecalculatorPage() {
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;

  const employees = useQuery(
    api.employees.list,
    workspaceId ? { workspaceId } : "skip",
  );
  const logs = useQuery(
    api.workforceAdmin.listLeaveRecalculations,
    workspaceId ? { workspaceId } : "skip",
  );
  const recalculate = useMutation(api.workforceAdmin.recalculateEmployeeLeave);

  const [employeeId, setEmployeeId] = useState("");
  const [leavingDate, setLeavingDate] = useState("2026-11-30");
  const [adjustedNoticeDays, setAdjustedNoticeDays] = useState("0");
  const [running, setRunning] = useState(false);

  const handleRecalculate = async () => {
    if (!workspaceId) return;
    const targetEmp = (employeeId || employees?.[0]?._id) as
      | Id<"employees">
      | undefined;
    if (!targetEmp) return;
    setRunning(true);
    try {
      await recalculate({
        workspaceId,
        employeeId: targetEmp,
        leavingDate,
        adjustedNoticeDays: Number.parseFloat(adjustedNoticeDays) || 0,
      });
      toast.success("Leave recalculation completed.");
    } catch (err: any) {
      toast.error(err?.message ?? "Failed to recalculate leave.");
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <WorkforceHeader
        currentCategory="leave"
        currentPageTitle="Leave Recalculator"
      />
      <div className="mx-4 sm:mx-8 mt-4 space-y-4 pb-12">
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Employee
              </label>
              <select
                value={employeeId || employees?.[0]?._id || ""}
                onChange={(e) => setEmployeeId(e.target.value)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs bg-white"
              >
                {(employees ?? []).map((emp: any) => (
                  <option key={emp._id} value={emp._id}>
                    {emp.firstName} {emp.lastName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Leaving Date
              </label>
              <input
                type="date"
                value={leavingDate}
                onChange={(e) => setLeavingDate(e.target.value)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Notice Period Adjustment (Days)
              </label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={adjustedNoticeDays}
                onChange={(e) => setAdjustedNoticeDays(e.target.value)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs w-28"
              />
            </div>
          </div>
          <button
            type="button"
            disabled={running}
            onClick={handleRecalculate}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {running ? "Recalculating..." : "Recalculate Leave"}
          </button>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Employee Name</th>
                <th className="px-4 py-2.5 font-semibold">Leaving Date</th>
                <th className="px-4 py-2.5 font-semibold text-right">
                  Previous Balance
                </th>
                <th className="px-4 py-2.5 font-semibold text-right">
                  Notice Adjusted
                </th>
                <th className="px-4 py-2.5 font-semibold text-right">
                  Recalculated Balance
                </th>
                <th className="px-4 py-2.5 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs === undefined ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center">
                    <Loader2 className="h-5 w-5 animate-spin text-blue-600 mx-auto" />
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">
                    Total Items: 0
                  </td>
                </tr>
              ) : (
                logs.map((l: any) => (
                  <tr key={l._id} className="hover:bg-slate-50/50">
                    <td className="px-4 py-2.5 font-medium text-slate-800">
                      {l.employeeName}
                    </td>
                    <td className="px-4 py-2.5">{l.leavingDate}</td>
                    <td className="px-4 py-2.5 text-right">
                      {l.previousBalance}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {l.adjustedNoticeDays}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold text-[#3557CA]">
                      {l.recalculatedBalance}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                        {l.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
