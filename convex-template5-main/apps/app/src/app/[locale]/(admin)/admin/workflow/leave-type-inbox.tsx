"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import { HrPage, card, thRow } from "../_hr-kit/hr-kit";
import { EmptyState, empName, empNo, fmtDate } from "../payroll/_components/payroll-parity-ui";
import { WorkflowHeader } from "./workflow-header";

/** greytHR workflow module screen (Review/Monitor, Pending/Completed) for one leave type. */
export function LeaveTypeInbox({
  moduleId,
  moduleName,
  leaveType,
}: {
  moduleId: "leave-comp-off" | "rh-leave";
  moduleName: string;
  leaveType: "comp_off" | "restricted_holiday";
}) {
  const { current, workspaces } = useWorkspace();
  const ws = current ?? workspaces[0]?._id;
  const [tab, setTab] = useState<"review" | "monitor">("review");
  const [state, setState] = useState<"pending" | "completed">("pending");
  const requests = useQuery(api.leaves.list, ws ? { workspaceId: ws } : "skip");
  const employees = useQuery(api.employees.list, ws ? { workspaceId: ws } : "skip");
  const review = useMutation(api.leaves.review);
  const act = async (requestId: Id<"leaveRequests">, status: "approved" | "rejected") => {
    if (!ws) return;
    try {
      await review({ workspaceId: ws, requestId, status });
      toast.success(status === "approved" ? "Approved" : "Rejected");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  };
  const empMap = new Map((employees ?? []).map((e) => [e._id, e]));
  const rows = (requests ?? []).filter(
    (r) => r.leaveType === leaveType && (state === "pending") === (r.status === "pending"),
  );

  return (
    <HrPage header={<WorkflowHeader currentModule={moduleId} currentPageTitle={moduleName} />}>
      <div className="-mt-4 flex gap-4 border-b border-[#E4E7EC]">
        {(["review", "monitor"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`py-2 text-xs ${tab === t ? "border-b-2 border-[#3B5BDB] text-[#3B5BDB]" : "text-slate-600"}`}
          >
            {t === "review" ? "Review" : "Monitor"}
          </button>
        ))}
      </div>

      <div className="flex justify-center">
        <div className="flex rounded-full border border-[#E4E7EC] bg-white p-0.5 text-xs">
          {(["pending", "completed"] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setState(s)}
              className={`rounded-full px-3 py-1 ${state === s ? "bg-[#EEF2FF] text-[#3B5BDB]" : "text-slate-600"}`}
            >
              {s === "pending" ? "Pending" : "Completed"}
            </button>
          ))}
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title="Nothing to show"
          subtitle={`Your ${state === "pending" ? "Pending" : "Completed"} Requests will appear here`}
        />
      ) : (
        <div className={`${card} overflow-hidden`}>
          <table className="w-full text-xs">
            <thead>
              <tr className={thRow}>
                {["Employee", "From Date", "To Date", "Days", "Reason", "Status", ""].map((h) => (
                  <th key={h} className="px-3 py-2.5 text-left font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const e = empMap.get(r.employeeId);
                return (
                  <tr key={r._id} className="border-t border-[#E4E7EC]">
                    <td className="px-3 py-2">
                      {empName(e)} {e && <span className="text-slate-500">[{empNo(e)}]</span>}
                    </td>
                    <td className="px-3 py-2">{fmtDate(r.startDate)}</td>
                    <td className="px-3 py-2">{fmtDate(r.endDate)}</td>
                    <td className="px-3 py-2">{r.daysCount}</td>
                    <td className="px-3 py-2">{r.reason}</td>
                    <td className="px-3 py-2 capitalize">{r.status}</td>
                    <td className="space-x-2 px-3 py-2 text-right">
                      {r.status === "pending" && tab === "review" && (
                        <>
                          <button type="button" className="text-[#3B5BDB] hover:underline" onClick={() => act(r._id, "approved")}>
                            Approve
                          </button>
                          <button type="button" className="text-red-600 hover:underline" onClick={() => act(r._id, "rejected")}>
                            Reject
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </HrPage>
  );
}
