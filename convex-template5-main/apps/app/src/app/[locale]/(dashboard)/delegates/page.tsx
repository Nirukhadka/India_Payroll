"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { Button } from "@v1/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@v1/ui/dialog";
import { useMutation, useQuery } from "convex/react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { useState } from "react";

type WorkflowType = "leave_approvals" | "attendance_approvals" | "all";

const WORKFLOW_LABELS: Record<WorkflowType, string> = {
  leave_approvals: "Leave Approvals",
  attendance_approvals: "Attendance Approvals",
  all: "All Operational Approvals",
};

export default function DelegatesPage() {
  const { current: workspaceId } = useWorkspace();
  const scoped = workspaceId ? { workspaceId } : "skip";

  const me = useQuery(api.employees.getMyProfile, scoped);
  const delegates = useQuery(api.delegates.getMyDelegates, scoped);
  const employees = useQuery(api.employees.list, scoped);

  const setDelegate = useMutation(api.delegates.setDelegate);
  const deactivateDelegate = useMutation(api.delegates.deactivateDelegate);

  const [targetEmpId, setTargetEmpId] = useState<string>("");
  const [workflowType, setWorkflowType] = useState<
    "leave_approvals" | "attendance_approvals" | "all"
  >("leave_approvals");
  const [startDate, setStartDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [endDate, setEndDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [filter, setFilter] = useState<WorkflowType | "">("");
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);

  const handleSetDelegate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspaceId) return;
    setSubmitError(null);
    setSubmitSuccess(null);

    if (!targetEmpId) {
      setSubmitError("Please select a colleague to delegate workflows to.");
      return;
    }

    if (startDate > endDate) {
      setSubmitError("Start date cannot be after end date.");
      return;
    }

    setIsSubmitting(true);
    try {
      await setDelegate({
        workspaceId,
        delegateEmployeeId: targetEmpId as Id<"employees">,
        workflowType,
        startDate,
        endDate,
        notes: notes.trim() || undefined,
      });
      setSubmitSuccess("Workflow delegate assigned successfully.");
      setNotes("");
    } catch (err) {
      setSubmitError((err as Error).message || "Failed to assign delegate.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeactivate = async (delegateId: Id<"workflowDelegates">) => {
    if (!workspaceId) return;
    try {
      await deactivateDelegate({ workspaceId, delegateId });
    } catch (err) {
      alert((err as Error).message || "Failed to deactivate delegate.");
    }
  };

  if (!workspaceId) {
    return <div className="p-8 text-muted-foreground">Select a workspace.</div>;
  }

  // Filter out myself from delegate choices
  const eligiblePeers = employees?.filter((e) => !me || e._id !== me._id) ?? [];

  const rows = (delegates ?? []).filter(
    (d) => !filter || d.workflowType === filter,
  );
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageRows = rows.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );
  const myName = me ? `${me.firstName} ${me.lastName}` : "";

  return (
    <div className="w-full space-y-3 px-4 py-3">
      {/* Filter + action row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <label
            htmlFor="workflow-filter"
            className="text-xs font-medium text-slate-600 dark:text-slate-300"
          >
            Work Flow :
          </label>
          <select
            id="workflow-filter"
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value as WorkflowType | "");
              setPage(1);
            }}
            className="h-8 min-w-[200px] rounded-[4px] border border-[#D0D5DD] bg-white px-2 text-xs focus:border-[#0091FF] focus:outline-none dark:border-border dark:bg-card"
          >
            <option value="">Show All Data</option>
            {(Object.keys(WORKFLOW_LABELS) as WorkflowType[]).map((k) => (
              <option key={k} value={k}>
                {WORKFLOW_LABELS[k]}
              </option>
            ))}
          </select>
        </div>
        <Button
          size="sm"
          className="h-8 text-xs"
          onClick={() => {
            setSubmitError(null);
            setSubmitSuccess(null);
            setAddOpen(true);
          }}
        >
          Add Delegates
        </Button>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-[4px] border border-[#E4E7EC] bg-white dark:border-border dark:bg-card">
        <div className="border-b border-[#E4E7EC] px-4 py-2.5 text-sm font-semibold text-slate-700 dark:border-border dark:text-slate-200">
          Workflow Delegates
        </div>
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F5F6F8] text-slate-600 dark:bg-muted/50 dark:text-slate-300">
            <tr>
              <th className="px-4 py-2 font-semibold">User</th>
              <th className="px-4 py-2 font-semibold">Work Flow</th>
              <th className="px-4 py-2 font-semibold">From Date</th>
              <th className="px-4 py-2 font-semibold">To date</th>
              <th className="px-4 py-2 font-semibold">Delegates</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EEF0F3] dark:divide-border/50">
            {delegates === undefined ? (
              <tr>
                <td colSpan={5} className="py-10 text-center text-slate-400">
                  <Loader2 className="mx-auto h-5 w-5 animate-spin" />
                </td>
              </tr>
            ) : pageRows.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-10 text-center text-slate-500">
                  No records to view
                </td>
              </tr>
            ) : (
              pageRows.map((d) => (
                <tr
                  key={d._id}
                  className="hover:bg-slate-50 dark:hover:bg-muted/30"
                >
                  <td className="px-4 py-2.5 text-slate-700 dark:text-slate-200">
                    {myName}
                  </td>
                  <td className="px-4 py-2.5 text-slate-700 dark:text-slate-200">
                    {WORKFLOW_LABELS[d.workflowType as WorkflowType] ??
                      d.workflowType}
                  </td>
                  <td className="px-4 py-2.5 text-slate-700 dark:text-slate-200">
                    {d.startDate}
                  </td>
                  <td className="px-4 py-2.5 text-slate-700 dark:text-slate-200">
                    {d.endDate}
                  </td>
                  <td className="px-4 py-2.5 text-slate-700 dark:text-slate-200">
                    <div className="flex items-center gap-3">
                      <span>
                        {d.delegateName}
                        {d.delegateEmpId ? ` (${d.delegateEmpId})` : ""}
                      </span>
                      {d.status === "active" ? (
                        <button
                          type="button"
                          onClick={() => handleDeactivate(d._id)}
                          className="text-[#0091FF] hover:underline"
                        >
                          Deactivate
                        </button>
                      ) : (
                        <span className="capitalize text-slate-400">
                          {d.status}
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Pagination */}
        <div className="flex items-center justify-end gap-3 border-t border-[#E4E7EC] px-4 py-2 text-xs text-slate-600 dark:border-border dark:text-slate-300">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => setPage(currentPage - 1)}
            className="px-1 disabled:opacity-40"
            aria-label="Previous page"
          >
            &lsaquo;
          </button>
          <span>
            Page {currentPage} of {totalPages}
          </span>
          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => setPage(currentPage + 1)}
            className="px-1 disabled:opacity-40"
            aria-label="Next page"
          >
            &rsaquo;
          </button>
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
            className="h-7 rounded-[4px] border border-[#D0D5DD] bg-white px-1 dark:border-border dark:bg-card"
            aria-label="Rows per page"
          >
            {[10, 20, 50].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Add Delegates dialog (existing form, unchanged logic) */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Assign New Workflow Delegate</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSetDelegate} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-primary/80 mb-1.5">
                Select Colleague Delegate{" "}
                <span className="text-destructive">*</span>
              </label>
              <select
                required
                value={targetEmpId}
                onChange={(e) => setTargetEmpId(e.target.value)}
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none"
              >
                <option value="">Choose a team member...</option>
                {eligiblePeers.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.firstName} {p.lastName} ({p.department || "General"})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-primary/80 mb-1.5">
                Workflow Authorization{" "}
                <span className="text-destructive">*</span>
              </label>
              <select
                value={workflowType}
                onChange={(e) =>
                  setWorkflowType(
                    e.target.value as
                      | "leave_approvals"
                      | "attendance_approvals"
                      | "all",
                  )
                }
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none"
              >
                <option value="leave_approvals">Leave Approvals Only</option>
                <option value="attendance_approvals">
                  Attendance Approvals Only
                </option>
                <option value="all">All Operational Approvals</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-primary/80 mb-1.5">
                  Start Date <span className="text-destructive">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-primary/80 mb-1.5">
                  End Date <span className="text-destructive">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-primary/80 mb-1.5">
                Handover Notes (Optional)
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Delegation instructions for planned vacation / out of office..."
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
            </div>

            {submitError && (
              <div className="flex items-center gap-2 rounded-md bg-destructive/10 p-3 text-xs text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            {submitSuccess && (
              <div className="flex items-center gap-2 rounded-md bg-emerald-500/10 p-3 text-xs text-emerald-500">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{submitSuccess}</span>
              </div>
            )}

            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full text-xs"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving…
                </>
              ) : (
                "Confirm Delegation"
              )}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
