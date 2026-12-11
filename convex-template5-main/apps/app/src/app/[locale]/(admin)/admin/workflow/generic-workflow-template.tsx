"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { Download, Filter, Plus, Search, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { WorkflowHeader } from "./workflow-header";

export type WorkflowModuleKey =
  | "leave"
  | "leave_comp_off"
  | "leave_cancel"
  | "help_desk"
  | "rh_leave"
  | "onboarding"
  | "resignation"
  | "confirmation";

interface GenericWorkflowPageProps {
  moduleName: string;
  moduleId:
    | "leave"
    | "leave-comp-off"
    | "leave-cancel"
    | "help-desk"
    | "rh-leave"
    | "employee-onboarding"
    | "resignation"
    | "confirmation"
    | "setup";
  description?: string;
}

function mapModuleIdToKey(
  moduleId: GenericWorkflowPageProps["moduleId"],
): WorkflowModuleKey {
  switch (moduleId) {
    case "leave-comp-off":
      return "leave_comp_off";
    case "leave-cancel":
      return "leave_cancel";
    case "help-desk":
      return "help_desk";
    case "rh-leave":
      return "rh_leave";
    case "employee-onboarding":
      return "onboarding";
    case "resignation":
      return "resignation";
    case "confirmation":
      return "confirmation";
    default:
      return "leave";
  }
}

export function GenericWorkflowTemplate({
  moduleName,
  moduleId,
}: GenericWorkflowPageProps) {
  const { current: workspaceId } = useWorkspace();
  const moduleKey = mapModuleIdToKey(moduleId);

  const [primaryTab, setPrimaryTab] = useState<"review" | "monitor">("review");
  const [statusTab, setStatusTab] = useState<"pending" | "completed">("pending");
  const [search, setSearch] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [selectedIds, setSelectedIds] = useState<Id<"workflowRequests">[]>([]);

  const [detailRequestId, setDetailRequestId] =
    useState<Id<"workflowRequests"> | null>(null);
  const [remarks, setRemarks] = useState("");
  const [ccEmails, setCcEmails] = useState("");
  const [acting, setActing] = useState(false);

  const [submitOpen, setSubmitOpen] = useState(false);
  const [newEmployeeId, setNewEmployeeId] = useState("");
  const [newReason, setNewReason] = useState("");
  const [newFrom, setNewFrom] = useState("");
  const [newTo, setNewTo] = useState("");
  const [newSubType, setNewSubType] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (detailRequestId) setDetailRequestId(null);
        if (submitOpen) setSubmitOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [detailRequestId, submitOpen]);

  const employees = useQuery(
    api.employees.list,
    workspaceId ? { workspaceId } : "skip",
  );
  const requests = useQuery(
    api.workflowEngine.listWorkflowRequests,
    workspaceId
      ? {
          workspaceId,
          module: moduleKey,
          statusTab,
          search: search || undefined,
          fromDate: fromDate || undefined,
          toDate: toDate || undefined,
        }
      : "skip",
  );
  const details = useQuery(
    api.workflowEngine.getWorkflowRequestDetails,
    workspaceId && detailRequestId
      ? { workspaceId, requestId: detailRequestId }
      : "skip",
  );

  const actOnRequest = useMutation(api.workflowEngine.actOnWorkflowRequest);
  const submitRequest = useMutation(api.workflowEngine.submitWorkflowRequest);

  const showCheckboxes =
    primaryTab === "monitor" && statusTab === "pending" && (requests?.length ?? 0) > 0;

  const handleAction = async (
    reqId: Id<"workflowRequests">,
    action: "approve" | "reject" | "withdraw",
  ) => {
    if (!workspaceId) return;
    setActing(true);
    try {
      await actOnRequest({
        workspaceId,
        requestId: reqId,
        action,
        remarks: remarks.trim() || undefined,
        ccEmails: ccEmails.trim() || undefined,
      });
      setRemarks("");
      setDetailRequestId(null);
      setSelectedIds((prev) => prev.filter((id) => id !== reqId));
    } finally {
      setActing(false);
    }
  };

  const handleBulkAction = async (action: "approve" | "reject" | "withdraw") => {
    if (!workspaceId || selectedIds.length === 0) return;
    setActing(true);
    try {
      for (const id of selectedIds) {
        await actOnRequest({ workspaceId, requestId: id, action });
      }
      setSelectedIds([]);
    } finally {
      setActing(false);
    }
  };

  const handleExportCsv = () => {
    if (!requests || requests.length === 0) return;
    const headers = [
      "Request No",
      "Employee",
      "Employee Code",
      "Currently With",
      "Status",
      "Submitted On",
    ];
    const rows = requests.map((r) => [
      r.requestNumber,
      r.employeeName,
      r.employeeCode,
      r.currentReviewerName,
      r.status,
      new Date(r.submittedAt).toISOString().slice(0, 10),
    ]);
    const csv = [headers, ...rows].map((row) => row.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${moduleId}-${statusTab}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSubmitNew = async () => {
    if (!workspaceId) return;
    if (!newEmployeeId) {
      setSubmitError("Please select an employee");
      return;
    }
    setSubmitError(null);
    try {
      await submitRequest({
        workspaceId,
        employeeId: newEmployeeId as Id<"employees">,
        module: moduleKey,
        title: moduleName,
        reason: newReason.trim() || undefined,
        metadata: {
          leaveType: newSubType || "Casual Leave",
          fromDate: newFrom || new Date().toISOString().slice(0, 10),
          toDate: newTo || new Date().toISOString().slice(0, 10),
          days: 1,
          category: newSubType || "General",
          subject: newReason || moduleName,
          holidayName: newSubType || "Restricted Holiday",
          requestedLwd: newTo || new Date().toISOString().slice(0, 10),
        },
      });
      setSubmitOpen(false);
      setNewReason("");
    } catch (err: unknown) {
      setSubmitError(err instanceof Error ? err.message : "Failed to submit");
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <WorkflowHeader currentModule={moduleId} currentPageTitle={moduleName} />

      <div className="mx-4 sm:mx-8 mt-4 space-y-4 pb-20">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Link href="/admin" className="hover:text-slate-800">
              Home
            </Link>
            <span>&gt;</span>
            <span className="font-semibold text-slate-900">{moduleName}</span>
          </div>

          <button
            type="button"
            onClick={() => setSubmitOpen(true)}
            className="inline-flex items-center gap-1.5 rounded bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New {moduleName} Request</span>
          </button>
        </div>

        {/* Review / Monitor Tabs */}
        <div className="flex items-center gap-6 border-b border-slate-200 text-xs font-medium">
          <button
            type="button"
            onClick={() => {
              setPrimaryTab("review");
              setSelectedIds([]);
            }}
            className={`pb-2.5 border-b-2 cursor-pointer ${
              primaryTab === "review"
                ? "border-sky-600 text-sky-700 font-semibold"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            Review
          </button>
          <button
            type="button"
            onClick={() => {
              setPrimaryTab("monitor");
              setSelectedIds([]);
            }}
            className={`pb-2.5 border-b-2 cursor-pointer ${
              primaryTab === "monitor"
                ? "border-sky-600 text-sky-700 font-semibold"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            Monitor
          </button>
        </div>

        {/* Pending / Completed Segmented Control + Toolbar */}
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-md border border-slate-200 bg-slate-100 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => {
                  setStatusTab("pending");
                  setSelectedIds([]);
                }}
                className={`rounded px-3.5 py-1 font-medium cursor-pointer ${
                  statusTab === "pending"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Pending
              </button>
              <button
                type="button"
                onClick={() => {
                  setStatusTab("completed");
                  setSelectedIds([]);
                }}
                className={`rounded px-3.5 py-1 font-medium cursor-pointer ${
                  statusTab === "completed"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Completed
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-60">
                <Search className="absolute left-3 top-2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search by Employee details"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs outline-none focus:border-sky-500"
                />
              </div>
              <button
                type="button"
                disabled={!requests || requests.length === 0}
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>export</span>
              </button>
              <button
                type="button"
                onClick={() => setFilterOpen(!filterOpen)}
                className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Filter className="h-3.5 w-3.5" />
                <span>filter</span>
              </button>
            </div>
          </div>

          {filterOpen && (
            <div className="rounded border border-slate-200 bg-slate-50/70 p-3 flex flex-wrap items-end gap-3 text-xs">
              <div>
                <label className="block text-slate-500 mb-1">
                  Submitted On (From)
                </label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="rounded border border-slate-300 bg-white px-2.5 py-1 outline-none"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">
                  Submitted On (To)
                </label>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="rounded border border-slate-300 bg-white px-2.5 py-1 outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  setFromDate("");
                  setToDate("");
                }}
                className="rounded border border-slate-300 bg-white px-3 py-1 text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Reset
              </button>
            </div>
          )}

          {/* Empty State for Pending */}
          {statusTab === "pending" && (!requests || requests.length === 0) ? (
            <div className="py-12 text-center text-xs text-slate-500">
              Nothing to show - Your Pending Requests will appear here
            </div>
          ) : (
            <div className="overflow-x-auto rounded border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    {showCheckboxes && (
                      <th className="px-3 py-2.5 w-8">
                        <input
                          type="checkbox"
                          checked={
                            selectedIds.length > 0 &&
                            selectedIds.length === (requests?.length ?? 0)
                          }
                          onChange={(e) => {
                            if (e.target.checked && requests) {
                              setSelectedIds(requests.map((r) => r._id));
                            } else {
                              setSelectedIds([]);
                            }
                          }}
                        />
                      </th>
                    )}
                    <th className="px-3 py-2.5 font-semibold">Employee Details</th>
                    {moduleKey === "help_desk" ? (
                      <>
                        <th className="px-3 py-2.5 font-semibold">Ticket No.</th>
                        <th className="px-3 py-2.5 font-semibold">Category</th>
                        <th className="px-3 py-2.5 font-semibold">Subject</th>
                      </>
                    ) : moduleKey === "rh_leave" ? (
                      <>
                        <th className="px-3 py-2.5 font-semibold">Holiday</th>
                        <th className="px-3 py-2.5 font-semibold">Date</th>
                        <th className="px-3 py-2.5 font-semibold">Reason</th>
                      </>
                    ) : moduleKey === "resignation" ? (
                      <>
                        <th className="px-3 py-2.5 font-semibold">Requested LWD</th>
                        <th className="px-3 py-2.5 font-semibold">Reason</th>
                      </>
                    ) : moduleKey === "confirmation" ? (
                      <>
                        <th className="px-3 py-2.5 font-semibold">Joining Date</th>
                        <th className="px-3 py-2.5 font-semibold">Confirmation On</th>
                      </>
                    ) : (
                      <>
                        <th className="px-3 py-2.5 font-semibold">Leave Type</th>
                        <th className="px-3 py-2.5 font-semibold">From</th>
                        <th className="px-3 py-2.5 font-semibold">To</th>
                        <th className="px-3 py-2.5 font-semibold">Days</th>
                        <th className="px-3 py-2.5 font-semibold">Reason</th>
                      </>
                    )}
                    <th className="px-3 py-2.5 font-semibold">Currently With</th>
                    <th className="px-3 py-2.5 font-semibold">Submitted On</th>
                    <th className="px-3 py-2.5 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {!requests || requests.length === 0 ? (
                    <tr>
                      <td
                        colSpan={10}
                        className="px-3 py-8 text-center text-slate-500"
                      >
                        No results found
                      </td>
                    </tr>
                  ) : (
                    requests.map((r) => {
                      const meta = (r.metadata ?? {}) as Record<string, unknown>;
                      const checked = selectedIds.includes(r._id);
                      return (
                        <tr key={r._id} className="hover:bg-slate-50/70">
                          {showCheckboxes && (
                            <td className="px-3 py-2.5">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedIds((prev) => [...prev, r._id]);
                                  } else {
                                    setSelectedIds((prev) =>
                                      prev.filter((id) => id !== r._id),
                                    );
                                  }
                                }}
                              />
                            </td>
                          )}
                          <td className="px-3 py-2.5">
                            <div className="font-medium text-slate-900">
                              {r.employeeName}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {r.employeeCode || r.requestNumber}
                            </div>
                          </td>
                          {moduleKey === "help_desk" ? (
                            <>
                              <td className="px-3 py-2.5">{r.requestNumber}</td>
                              <td className="px-3 py-2.5">
                                {String(meta.category ?? "General")}
                              </td>
                              <td className="px-3 py-2.5">
                                {String(meta.subject ?? r.reason ?? "—")}
                              </td>
                            </>
                          ) : moduleKey === "rh_leave" ? (
                            <>
                              <td className="px-3 py-2.5">
                                {String(meta.holidayName ?? "Restricted Holiday")}
                              </td>
                              <td className="px-3 py-2.5">
                                {String(meta.fromDate ?? "—")}
                              </td>
                              <td className="px-3 py-2.5">{r.reason ?? "—"}</td>
                            </>
                          ) : moduleKey === "resignation" ? (
                            <>
                              <td className="px-3 py-2.5">
                                {String(meta.requestedLwd ?? "—")}
                              </td>
                              <td className="px-3 py-2.5">{r.reason ?? "—"}</td>
                            </>
                          ) : moduleKey === "confirmation" ? (
                            <>
                              <td className="px-3 py-2.5">
                                {String(meta.joiningDate ?? "—")}
                              </td>
                              <td className="px-3 py-2.5">
                                {String(meta.confirmationOn ?? "—")}
                              </td>
                            </>
                          ) : (
                            <>
                              <td className="px-3 py-2.5">
                                {String(meta.leaveType ?? "Leave")}
                              </td>
                              <td className="px-3 py-2.5">
                                {String(meta.fromDate ?? "—")}
                              </td>
                              <td className="px-3 py-2.5">
                                {String(meta.toDate ?? "—")}
                              </td>
                              <td className="px-3 py-2.5">
                                {String(meta.days ?? 1)}
                              </td>
                              <td className="px-3 py-2.5">{r.reason ?? "—"}</td>
                            </>
                          )}
                          <td className="px-3 py-2.5 text-slate-700">
                            {r.status === "pending"
                              ? r.currentReviewerName
                              : r.status.toUpperCase()}
                          </td>
                          <td className="px-3 py-2.5 text-slate-500">
                            {new Date(r.submittedAt).toLocaleDateString()}
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => setDetailRequestId(r._id)}
                              className="text-sky-600 font-medium hover:underline cursor-pointer"
                            >
                              View Details
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}

          <div className="text-xs text-slate-500">
            Total Items: {requests?.length ?? 0}
          </div>
        </div>
      </div>

      {/* Floating Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 flex items-center gap-4 rounded-lg bg-slate-900 px-5 py-2.5 text-xs text-white shadow-xl">
          <span className="font-semibold">
            {selectedIds.length} Record(s) Selected
          </span>
          <button
            type="button"
            disabled={acting}
            onClick={() => handleBulkAction("approve")}
            className="rounded bg-emerald-600 px-3 py-1 font-semibold hover:bg-emerald-700 cursor-pointer"
          >
            Accept
          </button>
          <button
            type="button"
            disabled={acting}
            onClick={() => handleBulkAction("reject")}
            className="rounded bg-rose-600 px-3 py-1 font-semibold hover:bg-rose-700 cursor-pointer"
          >
            Reject
          </button>
          <button
            type="button"
            disabled={acting}
            onClick={() => handleBulkAction("withdraw")}
            className="rounded bg-slate-700 px-3 py-1 font-semibold hover:bg-slate-600 cursor-pointer"
          >
            Withdraw
          </button>
        </div>
      )}

      {/* View Details Modal */}
      {detailRequestId && details && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-lg bg-white p-6 shadow-xl space-y-5 text-xs">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {details.employee
                    ? `${details.employee.firstName} ${details.employee.lastName}`
                    : "Employee"}{" "}
                  <span className="text-slate-500 font-normal">
                    ({details.request.requestNumber})
                  </span>
                </h3>
                <div className="text-[11px] text-slate-500">
                  Status: {details.request.status.toUpperCase()} · Level{" "}
                  {details.request.currentLevel} of {details.request.totalLevels}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetailRequestId(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded border border-slate-200 bg-slate-50/50 p-3">
              <div>
                <span className="text-slate-500">Module:</span>{" "}
                <span className="font-medium">{moduleName}</span>
              </div>
              <div>
                <span className="text-slate-500">Currently With:</span>{" "}
                <span className="font-medium">
                  {details.request.currentReviewerName}
                </span>
              </div>
              <div className="col-span-2">
                <span className="text-slate-500">Reason:</span>{" "}
                <span className="font-medium">
                  {details.request.reason ?? "—"}
                </span>
              </div>
            </div>

            {details.request.status === "pending" && (
              <div className="space-y-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Remarks
                  </label>
                  <textarea
                    rows={2}
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="Enter remarks..."
                    className="w-full rounded border border-slate-300 px-3 py-2 outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    CC (Separate multiple emails with Commas)
                  </label>
                  <input
                    type="text"
                    value={ccEmails}
                    onChange={(e) => setCcEmails(e.target.value)}
                    placeholder="hr@company.com"
                    className="w-full rounded border border-slate-300 px-3 py-1.5 outline-none focus:border-sky-500"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={acting}
                    onClick={() => handleAction(details.request._id, "approve")}
                    className="rounded bg-emerald-600 px-4 py-1.5 font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    disabled={acting}
                    onClick={() => handleAction(details.request._id, "reject")}
                    className="rounded bg-rose-600 px-4 py-1.5 font-semibold text-white hover:bg-rose-700 cursor-pointer"
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    disabled={acting}
                    onClick={() => handleAction(details.request._id, "withdraw")}
                    className="rounded border border-slate-300 px-4 py-1.5 font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Withdraw
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <div className="font-semibold text-slate-900">Workflow History</div>
              <div className="overflow-x-auto rounded border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="px-3 py-2">#</th>
                      <th className="px-3 py-2">When</th>
                      <th className="px-3 py-2">Step</th>
                      <th className="px-3 py-2">Owner</th>
                      <th className="px-3 py-2">Status</th>
                      <th className="px-3 py-2">Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {details.history.map((h, i) => (
                      <tr key={h._id}>
                        <td className="px-3 py-2 text-slate-500">{i + 1}</td>
                        <td className="px-3 py-2 text-slate-500">
                          {new Date(h.timestamp).toLocaleString()}
                        </td>
                        <td className="px-3 py-2 font-medium">{h.step}</td>
                        <td className="px-3 py-2">{h.ownerName}</td>
                        <td className="px-3 py-2 font-medium">{h.status}</td>
                        <td className="px-3 py-2 text-slate-600">
                          {h.remarks ?? "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Submit New Request Modal */}
      {submitOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl space-y-4 text-xs">
            <h3 className="text-sm font-bold text-slate-900">
              Submit {moduleName} Request
            </h3>
            {submitError && (
              <div className="rounded border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700">
                {submitError}
              </div>
            )}
            <div className="space-y-3">
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Employee *
                </label>
                <select
                  value={newEmployeeId}
                  onChange={(e) => setNewEmployeeId(e.target.value)}
                  className="w-full rounded border border-slate-300 px-3 py-2 outline-none"
                >
                  <option value="">Select Employee</option>
                  {(employees ?? []).map((emp) => (
                    <option key={emp._id} value={emp._id}>
                      {emp.firstName} {emp.lastName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Type / Category
                </label>
                <input
                  type="text"
                  placeholder="e.g., Sick Leave / IT Support"
                  value={newSubType}
                  onChange={(e) => setNewSubType(e.target.value)}
                  className="w-full rounded border border-slate-300 px-3 py-2 outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    From Date
                  </label>
                  <input
                    type="date"
                    value={newFrom}
                    onChange={(e) => setNewFrom(e.target.value)}
                    className="w-full rounded border border-slate-300 px-3 py-2 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    To Date
                  </label>
                  <input
                    type="date"
                    value={newTo}
                    onChange={(e) => setNewTo(e.target.value)}
                    className="w-full rounded border border-slate-300 px-3 py-2 outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Reason / Description
                </label>
                <textarea
                  rows={2}
                  value={newReason}
                  onChange={(e) => setNewReason(e.target.value)}
                  className="w-full rounded border border-slate-300 px-3 py-2 outline-none"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSubmitOpen(false)}
                className="rounded border border-slate-300 px-4 py-1.5 font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmitNew}
                className="rounded bg-sky-600 px-4 py-1.5 font-semibold text-white hover:bg-sky-700 cursor-pointer"
              >
                Submit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
