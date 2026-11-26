"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  Download,
  Eye,
  FileText,
  Filter,
  History,
  Inbox,
  Info,
  Loader2,
  Search,
  Shield,
  SlidersHorizontal,
  User,
  X,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { WorkflowHeader } from "../workflow-header";

interface LeaveRecordItem {
  _id: Id<"leaveRequests">;
  employeeId: Id<"employees">;
  leaveType:
    | "casual"
    | "sick"
    | "earned"
    | "unpaid"
    | "restricted_holiday"
    | "comp_off";
  startDate: string;
  endDate: string;
  session?: "full_day" | "session_1" | "session_2";
  daysCount: number;
  reason: string;
  status: "pending" | "approved" | "rejected" | "cancelled";
  createdAt: number;
  reviewedBy?: Id<"users">;
  reviewRemarks?: string;
  reviewedAt?: number;
  contactDetails?: string;
  fileAttachment?: string;
}

export default function LeaveWorkflowPage() {
  const { current, workspaces } = useWorkspace();
  const effectiveWorkspaceId = current ?? workspaces[0]?._id;

  const [activeMainTab, setActiveMainTab] = useState<"review" | "monitor">(
    "review",
  );
  const [activeSubTab, setActiveSubTab] = useState<"pending" | "completed">(
    "pending",
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState<string>("all");
  const [filterCount, setFilterCount] = useState(0);

  // Detail Drawer State
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedLeave, setSelectedLeave] = useState<LeaveRecordItem | null>(
    null,
  );

  // Review confirmation modal state
  const [reviewModalState, setReviewModalState] = useState<{
    isOpen: boolean;
    action: "approved" | "rejected";
    remarks: string;
    error: string | null;
    isSubmitting: boolean;
  }>({
    isOpen: false,
    action: "approved",
    remarks: "",
    error: null,
    isSubmitting: false,
  });

  const [actionSuccessMsg, setActionSuccessMsg] = useState<string | null>(null);
  const [actionErrorMsg, setActionErrorMsg] = useState<string | null>(null);

  // Live queries from Convex backend
  const liveLeaves = useQuery(
    api.leaves.list,
    effectiveWorkspaceId ? { workspaceId: effectiveWorkspaceId } : "skip",
  );

  const liveEmployees = useQuery(
    api.employees.list,
    effectiveWorkspaceId ? { workspaceId: effectiveWorkspaceId } : "skip",
  );

  // Leave Balances for selected employee
  const selectedEmployeeBalances = useQuery(
    api.leaves.getLeaveBalances,
    effectiveWorkspaceId && selectedLeave
      ? {
          workspaceId: effectiveWorkspaceId,
          employeeId: selectedLeave.employeeId,
        }
      : "skip",
  );

  // Live mutation for approval / rejection
  const reviewLeaveMutation = useMutation(api.leaves.review);

  // Map employees for fast lookup
  const empMap = useMemo(() => {
    const map = new Map<
      string,
      {
        name: string;
        code: string;
        dept: string;
        desig: string;
        email?: string;
        initials: string;
        color: string;
      }
    >();

    const colors = [
      "bg-purple-100 text-purple-700",
      "bg-sky-100 text-sky-700",
      "bg-emerald-100 text-emerald-700",
      "bg-amber-100 text-amber-700",
      "bg-indigo-100 text-indigo-700",
    ];

    (liveEmployees ?? []).forEach((emp, i) => {
      const name =
        `${emp.firstName || ""} ${emp.lastName || ""}`.trim() || "Employee";
      const initials = (
        (emp.firstName?.[0] || "") +
        (emp.lastName?.[0] || emp.firstName?.[1] || "E")
      ).toUpperCase();
      const code =
        emp.employeeIdNumber ??
        (emp._id ? emp._id.slice(-6).toUpperCase() : "EMP");
      const color = colors[i % colors.length] ?? "bg-slate-100 text-slate-700";
      map.set(emp._id, {
        name,
        code,
        dept: emp.department ?? "General",
        desig: emp.designation ?? "Associate",
        email: emp.email,
        initials,
        color,
      });
    });

    return map;
  }, [liveEmployees]);

  // Pending vs Completed requests
  const pendingRequests = useMemo(() => {
    return (liveLeaves ?? []).filter((l) => l.status === "pending");
  }, [liveLeaves]);

  const completedRequests = useMemo(() => {
    return (liveLeaves ?? []).filter(
      (l) =>
        l.status === "approved" ||
        l.status === "rejected" ||
        l.status === "cancelled",
    );
  }, [liveLeaves]);

  // Filtered lists
  const filteredPending = useMemo(() => {
    return pendingRequests.filter((req) => {
      const emp = empMap.get(req.employeeId);
      const matchesSearch =
        !searchTerm ||
        emp?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp?.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        req.reason?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesType = filterType === "all" || req.leaveType === filterType;
      return matchesSearch && matchesType;
    });
  }, [pendingRequests, empMap, searchTerm, filterType]);

  const filteredCompleted = useMemo(() => {
    return completedRequests.filter((req) => {
      const emp = empMap.get(req.employeeId);
      const matchesSearch =
        !searchTerm ||
        emp?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp?.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        req.reason?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesType = filterType === "all" || req.leaveType === filterType;
      return matchesSearch && matchesType;
    });
  }, [completedRequests, empMap, searchTerm, filterType]);

  // Selected employee past leave history (excluding current drawer leave)
  const employeeLeaveHistory = useMemo(() => {
    if (!selectedLeave || !liveLeaves) return [];
    return liveLeaves
      .filter(
        (l) =>
          l.employeeId === selectedLeave.employeeId &&
          l._id !== selectedLeave._id,
      )
      .slice(0, 5);
  }, [selectedLeave, liveLeaves]);

  const handleOpenDrawer = (record: LeaveRecordItem) => {
    setSelectedLeave(record);
    setDrawerOpen(true);
  };

  const handleCloseDrawer = () => {
    setDrawerOpen(false);
    setSelectedLeave(null);
  };

  const handleOpenActionModal = (action: "approved" | "rejected") => {
    setReviewModalState({
      isOpen: true,
      action,
      remarks:
        action === "approved" ? "Approved as per company leave policy." : "",
      error: null,
      isSubmitting: false,
    });
  };

  const handleConfirmReview = async () => {
    if (!selectedLeave || !effectiveWorkspaceId) return;

    if (!reviewModalState.remarks.trim()) {
      setReviewModalState((prev) => ({
        ...prev,
        error: "Review remarks are required before confirming.",
      }));
      return;
    }

    setReviewModalState((prev) => ({
      ...prev,
      isSubmitting: true,
      error: null,
    }));

    try {
      await reviewLeaveMutation({
        workspaceId: effectiveWorkspaceId,
        requestId: selectedLeave._id,
        status: reviewModalState.action,
        reviewRemarks: reviewModalState.remarks.trim(),
      });

      setActionSuccessMsg(
        `Leave request for ${empMap.get(selectedLeave.employeeId)?.name ?? "employee"} successfully ${reviewModalState.action}!`,
      );
      setTimeout(() => setActionSuccessMsg(null), 4000);

      setReviewModalState({
        isOpen: false,
        action: "approved",
        remarks: "",
        error: null,
        isSubmitting: false,
      });
      handleCloseDrawer();
    } catch (err: unknown) {
      const errMsg =
        err instanceof Error ? err.message : "Failed to review leave request.";
      setReviewModalState((prev) => ({
        ...prev,
        isSubmitting: false,
        error: errMsg,
      }));
    }
  };

  const formatLeaveTypeName = (type: string) => {
    switch (type) {
      case "casual":
        return "Casual Leave";
      case "sick":
        return "Sick Leave";
      case "earned":
        return "Earned Leave";
      case "restricted_holiday":
        return "Restricted Holiday";
      case "comp_off":
        return "Compensatory Off";
      case "unpaid":
        return "Unpaid Leave (LOP)";
      default:
        return type.toUpperCase();
    }
  };

  const formatSessionLabel = (session?: string) => {
    if (session === "session_1") return "Session 1 (First Half)";
    if (session === "session_2") return "Session 2 (Second Half)";
    return "Full Day";
  };

  const selectedEmpMeta = selectedLeave
    ? empMap.get(selectedLeave.employeeId)
    : null;

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <WorkflowHeader
        currentModule="leave"
        currentTab={activeMainTab}
        currentPageTitle="Leave Workflow"
      />

      <div className="mx-4 sm:mx-8 mt-4 space-y-4 pb-16">
        {/* Breadcrumb */}
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <Link
            href="/admin"
            className="hover:text-slate-800 transition-colors"
          >
            Home
          </Link>
          <span>&gt;</span>
          <Link
            href="/admin/leave/leave-calendar"
            className="hover:text-slate-800 transition-colors"
          >
            Leave
          </Link>
          <span>&gt;</span>
          <span className="font-semibold text-slate-900">
            Leave Workflow Review
          </span>
        </div>

        {/* Action success alert */}
        {actionSuccessMsg && (
          <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800 flex items-center justify-between shadow-2xs">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              <span className="font-semibold">{actionSuccessMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setActionSuccessMsg(null)}
              className="text-emerald-700 hover:text-emerald-900"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Action error alert */}
        {actionErrorMsg && (
          <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800 flex items-center justify-between shadow-2xs">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
              <span className="font-semibold">{actionErrorMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setActionErrorMsg(null)}
              className="text-rose-700 hover:text-rose-900"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Segmented Review vs Monitor Switcher */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-slate-200 pb-3 gap-3">
          <div className="inline-flex rounded-lg bg-slate-100 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActiveMainTab("review")}
              className={`rounded-md px-5 py-1.5 transition-all cursor-pointer ${
                activeMainTab === "review"
                  ? "bg-white text-sky-700 shadow-2xs font-bold"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Review
            </button>
            <button
              type="button"
              onClick={() => setActiveMainTab("monitor")}
              className={`rounded-md px-5 py-1.5 transition-all cursor-pointer ${
                activeMainTab === "monitor"
                  ? "bg-white text-sky-700 shadow-2xs font-bold"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Monitor
            </button>
          </div>

          {/* Sub tabs: Pending vs Completed */}
          <div className="flex items-center gap-6 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActiveSubTab("pending")}
              className={`pb-1 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                activeSubTab === "pending"
                  ? "border-sky-600 text-sky-700"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <span>Pending Requests</span>
              {pendingRequests.length > 0 && (
                <span className="rounded-full bg-sky-600 px-1.5 py-0.2 text-[10px] text-white">
                  {pendingRequests.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab("completed")}
              className={`pb-1 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                activeSubTab === "completed"
                  ? "border-sky-600 text-sky-700"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <span>Completed Requests</span>
              {completedRequests.length > 0 && (
                <span className="rounded-full bg-slate-200 px-1.5 py-0.2 text-[10px] text-slate-700">
                  {completedRequests.length}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 rounded-lg border border-[#E2E8F0] bg-white shadow-2xs">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search employee, ID, reason..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-sky-500 focus:bg-white transition-all"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-slate-500 font-medium hidden sm:inline">
                Type:
              </span>
              <select
                value={filterType}
                onChange={(e) => {
                  setFilterType(e.target.value);
                  setFilterCount(e.target.value === "all" ? 0 : 1);
                }}
                aria-label="Filter Leave Type"
                className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none cursor-pointer"
              >
                <option value="all">All Leave Types</option>
                <option value="casual">Casual Leave</option>
                <option value="sick">Sick Leave</option>
                <option value="earned">Earned Leave</option>
                <option value="restricted_holiday">Restricted Holiday</option>
                <option value="comp_off">Comp Off</option>
                <option value="unpaid">Unpaid (LOP)</option>
              </select>
            </div>

            <Link
              href="/admin/leave/team-calendar"
              className="inline-flex items-center gap-1.5 rounded border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-100 transition-colors"
            >
              <Calendar className="h-3.5 w-3.5" />
              <span>Team Calendar</span>
            </Link>
          </div>
        </div>

        {/* Content Container */}
        {activeSubTab === "pending" ? (
          filteredPending.length === 0 ? (
            /* Empty State matching greytHR screenshot exactly */
            <div className="rounded-lg border border-[#E2E8F0] bg-white p-16 shadow-2xs text-center flex flex-col items-center justify-center min-h-[380px]">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-slate-50 border border-slate-100 text-slate-300 mb-4">
                <Inbox className="h-10 w-10 text-slate-400 stroke-1" />
              </div>
              <h3 className="text-base font-bold text-slate-800">
                Nothing to show
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Your Pending Requests will appear here
              </p>
            </div>
          ) : (
            /* Active Pending Requests Table */
            <div className="rounded-lg border border-[#E2E8F0] bg-white shadow-2xs overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 border-b border-slate-100 text-slate-500 font-semibold">
                  <tr>
                    <th className="py-3 px-4">Employee</th>
                    <th className="py-3 px-4">Leave Type</th>
                    <th className="py-3 px-4">Dates & Session</th>
                    <th className="py-3 px-4 text-center">Days</th>
                    <th className="py-3 px-4">Reason</th>
                    <th className="py-3 px-4 text-right">Review Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPending.map((req) => {
                    const emp = empMap.get(req.employeeId);
                    return (
                      <tr
                        key={req._id}
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            <div
                              className={`flex h-8 w-8 items-center justify-center rounded-full font-bold text-xs shrink-0 ${
                                emp?.color || "bg-sky-100 text-sky-700"
                              }`}
                            >
                              {emp?.initials || "EM"}
                            </div>
                            <div>
                              <div className="font-semibold text-slate-900">
                                {emp?.name ||
                                  `Employee #${req.employeeId.slice(-6).toUpperCase()}`}
                              </div>
                              <div className="text-[11px] text-slate-400">
                                #
                                {emp?.code ||
                                  req.employeeId.slice(-6).toUpperCase()}{" "}
                                • {emp?.dept || "General"}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                            {formatLeaveTypeName(req.leaveType)}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          <div className="font-medium text-slate-800">
                            {req.startDate}{" "}
                            {req.startDate !== req.endDate
                              ? `to ${req.endDate}`
                              : ""}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {formatSessionLabel(req.session)}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-center font-bold text-slate-900">
                          {req.daysCount}
                        </td>
                        <td className="py-3 px-4 text-slate-600 max-w-[200px] truncate">
                          {req.reason}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              handleOpenDrawer(req as LeaveRecordItem)
                            }
                            className="inline-flex items-center gap-1.5 bg-sky-600 text-white px-3 py-1.5 rounded text-xs font-semibold hover:bg-sky-700 transition-colors shadow-2xs cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>Review & Act</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : /* Completed Table */
        filteredCompleted.length === 0 ? (
          <div className="rounded-lg border border-[#E2E8F0] bg-white p-16 shadow-2xs text-center flex flex-col items-center justify-center min-h-[380px]">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-slate-50 border border-slate-100 text-slate-300 mb-4">
              <CheckCircle2 className="h-10 w-10 text-slate-300 stroke-1" />
            </div>
            <h3 className="text-base font-bold text-slate-800">
              No Completed Requests
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Approved or rejected leave requests will be archived here.
            </p>
          </div>
        ) : (
          <div className="rounded-lg border border-[#E2E8F0] bg-white shadow-2xs overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50/50 text-slate-500 font-semibold">
                <tr>
                  <th className="py-3 px-4">Employee Details</th>
                  <th className="py-3 px-4">Leave Type</th>
                  <th className="py-3 px-4">Dates</th>
                  <th className="py-3 px-4 text-center">Days</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Reviewer Remarks</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCompleted.map((item) => {
                  const emp = empMap.get(item.employeeId);
                  return (
                    <tr
                      key={item._id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`flex h-8 w-8 items-center justify-center rounded-full font-bold text-xs shrink-0 ${
                              emp?.color || "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {emp?.initials || "EM"}
                          </div>
                          <div>
                            <div className="font-semibold text-slate-800">
                              {emp?.name ||
                                `Employee #${item.employeeId.slice(-6).toUpperCase()}`}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              #
                              {emp?.code ||
                                item.employeeId.slice(-6).toUpperCase()}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-700">
                          {formatLeaveTypeName(item.leaveType)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {item.startDate}{" "}
                        {item.startDate !== item.endDate
                          ? `to ${item.endDate}`
                          : ""}
                      </td>
                      <td className="py-3 px-4 text-center font-semibold text-slate-700">
                        {item.daysCount}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${
                            item.status === "approved"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : item.status === "rejected"
                                ? "bg-rose-50 text-rose-700 border border-rose-200"
                                : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {item.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-500 max-w-[200px] truncate">
                        {item.reviewRemarks || "-"}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            handleOpenDrawer(item as LeaveRecordItem)
                          }
                          className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 hover:text-sky-800 transition-colors cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Details</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ═════════════════════════════════════════════════════════════════════ */}
      {/* LEAVE REVIEW DETAIL SLIDE-OVER DRAWER (greytHR Parity)                 */}
      {/* ═════════════════════════════════════════════════════════════════════ */}
      {drawerOpen && selectedLeave && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/40 backdrop-blur-2xs transition-opacity animate-in fade-in duration-200">
          <div className="absolute inset-y-0 right-0 flex max-w-full pl-10">
            <div className="w-screen max-w-xl bg-white shadow-2xl flex flex-col justify-between overflow-y-auto">
              {/* Drawer Header */}
              <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center justify-between sticky top-0 z-10">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-full font-bold text-sm ${
                      selectedEmpMeta?.color || "bg-sky-100 text-sky-700"
                    }`}
                  >
                    {selectedEmpMeta?.initials || "EM"}
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      {selectedEmpMeta?.name || "Employee"}
                    </h2>
                    <p className="text-xs text-slate-500">
                      #
                      {selectedEmpMeta?.code ||
                        selectedLeave.employeeId.slice(-6).toUpperCase()}{" "}
                      • {selectedEmpMeta?.dept || "General"} •{" "}
                      {selectedEmpMeta?.desig || "Associate"}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCloseDrawer}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition-colors"
                  aria-label="Close drawer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Drawer Body */}
              <div className="p-6 space-y-6 text-xs text-slate-700 flex-1">
                {/* Status Badge */}
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <span className="text-xs text-slate-500 font-medium">
                    Application Status:
                  </span>
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded text-xs font-bold ${
                      selectedLeave.status === "pending"
                        ? "bg-amber-50 text-amber-800 border border-amber-200"
                        : selectedLeave.status === "approved"
                          ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                          : "bg-rose-50 text-rose-800 border border-rose-200"
                    }`}
                  >
                    {selectedLeave.status.toUpperCase()}
                  </span>
                </div>

                {/* Leave Details Grid */}
                <div>
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5 text-sky-600" />
                    <span>Leave Request Information</span>
                  </h3>
                  <div className="grid grid-cols-2 gap-4 rounded-lg bg-slate-50 p-4 border border-slate-100">
                    <div>
                      <span className="text-[11px] text-slate-400 block mb-0.5">
                        Leave Type
                      </span>
                      <span className="font-semibold text-slate-900 text-xs">
                        {formatLeaveTypeName(selectedLeave.leaveType)}
                      </span>
                    </div>

                    <div>
                      <span className="text-[11px] text-slate-400 block mb-0.5">
                        Total Duration
                      </span>
                      <span className="font-bold text-slate-900 text-xs">
                        {selectedLeave.daysCount} Day(s)
                      </span>
                    </div>

                    <div>
                      <span className="text-[11px] text-slate-400 block mb-0.5">
                        From Date
                      </span>
                      <span className="font-medium text-slate-800 text-xs">
                        {selectedLeave.startDate}
                      </span>
                    </div>

                    <div>
                      <span className="text-[11px] text-slate-400 block mb-0.5">
                        To Date
                      </span>
                      <span className="font-medium text-slate-800 text-xs">
                        {selectedLeave.endDate}
                      </span>
                    </div>

                    <div>
                      <span className="text-[11px] text-slate-400 block mb-0.5">
                        Session / Timing
                      </span>
                      <span className="font-medium text-slate-800 text-xs">
                        {formatSessionLabel(selectedLeave.session)}
                      </span>
                    </div>

                    <div>
                      <span className="text-[11px] text-slate-400 block mb-0.5">
                        Applied On
                      </span>
                      <span className="font-medium text-slate-800 text-xs">
                        {new Date(selectedLeave.createdAt).toLocaleDateString(
                          "en-IN",
                          {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          },
                        )}
                      </span>
                    </div>

                    <div className="col-span-2 pt-2 border-t border-slate-200/60">
                      <span className="text-[11px] text-slate-400 block mb-1">
                        Reason for Leave
                      </span>
                      <p className="font-medium text-slate-800 bg-white p-2.5 rounded border border-slate-200 leading-relaxed">
                        {selectedLeave.reason || "No reason specified."}
                      </p>
                    </div>

                    {selectedLeave.contactDetails && (
                      <div className="col-span-2">
                        <span className="text-[11px] text-slate-400 block mb-0.5">
                          Contact While on Leave
                        </span>
                        <span className="font-medium text-slate-800">
                          {selectedLeave.contactDetails}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Available Leave Balance Matrix */}
                <div>
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                    <Shield className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Employee Available Leave Balances</span>
                  </h3>
                  {selectedEmployeeBalances ? (
                    <div className="grid grid-cols-3 gap-2.5">
                      <div className="rounded-lg border border-slate-200 bg-white p-3 text-center">
                        <span className="text-[11px] text-slate-400 block font-medium">
                          Sick Leave
                        </span>
                        <span className="text-base font-bold text-emerald-600">
                          {selectedEmployeeBalances.sick.balance}
                        </span>
                        <span className="text-[10px] text-slate-400 block">
                          of {selectedEmployeeBalances.sick.granted} granted
                        </span>
                      </div>

                      <div className="rounded-lg border border-slate-200 bg-white p-3 text-center">
                        <span className="text-[11px] text-slate-400 block font-medium">
                          Casual Leave
                        </span>
                        <span className="text-base font-bold text-sky-600">
                          {selectedEmployeeBalances.casual.balance}
                        </span>
                        <span className="text-[10px] text-slate-400 block">
                          of {selectedEmployeeBalances.casual.granted} granted
                        </span>
                      </div>

                      <div className="rounded-lg border border-slate-200 bg-white p-3 text-center">
                        <span className="text-[11px] text-slate-400 block font-medium">
                          Earned Leave
                        </span>
                        <span className="text-base font-bold text-amber-600">
                          {selectedEmployeeBalances.earned.balance}
                        </span>
                        <span className="text-[10px] text-slate-400 block">
                          of {selectedEmployeeBalances.earned.granted} granted
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center p-4 bg-slate-50 rounded border border-slate-200 text-slate-400">
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      <span>Loading balances...</span>
                    </div>
                  )}
                </div>

                {/* Approval Workflow Timeline */}
                <div>
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-indigo-600" />
                    <span>Approval Workflow Timeline</span>
                  </h3>
                  <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
                    {/* Step 1: Submission */}
                    <div className="flex items-start gap-3">
                      <div className="h-5 w-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-[10px] font-bold mt-0.5">
                        ✓
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-slate-800">
                            Submitted by Employee
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {new Date(
                              selectedLeave.createdAt,
                            ).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500">
                          Application placed in approval queue.
                        </p>
                      </div>
                    </div>

                    {/* Step 2: Line Manager / Admin Review */}
                    <div className="flex items-start gap-3 pt-2 border-t border-slate-100">
                      <div
                        className={`h-5 w-5 rounded-full flex items-center justify-center text-[10px] font-bold mt-0.5 ${
                          selectedLeave.status === "pending"
                            ? "bg-amber-100 text-amber-700 animate-pulse"
                            : selectedLeave.status === "approved"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-rose-100 text-rose-700"
                        }`}
                      >
                        {selectedLeave.status === "pending"
                          ? "●"
                          : selectedLeave.status === "approved"
                            ? "✓"
                            : "✕"}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-slate-800">
                            Administrator Review
                          </span>
                          {selectedLeave.reviewedAt && (
                            <span className="text-[10px] text-slate-400">
                              {new Date(
                                selectedLeave.reviewedAt,
                              ).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500">
                          {selectedLeave.status === "pending"
                            ? "Pending decision from Payroll / HR Administrator"
                            : selectedLeave.reviewRemarks ||
                              `Marked as ${selectedLeave.status}`}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Previous Leave History */}
                <div>
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                    <History className="h-3.5 w-3.5 text-slate-600" />
                    <span>Recent Leave History (Past 5 Records)</span>
                  </h3>
                  {employeeLeaveHistory.length === 0 ? (
                    <p className="text-[11px] text-slate-400 bg-slate-50 p-3 rounded border border-slate-100 text-center">
                      No prior leave records for this employee.
                    </p>
                  ) : (
                    <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
                      <table className="w-full text-left text-[11px]">
                        <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
                          <tr>
                            <th className="py-2 px-3">Type</th>
                            <th className="py-2 px-3">Dates</th>
                            <th className="py-2 px-3 text-center">Days</th>
                            <th className="py-2 px-3 text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {employeeLeaveHistory.map((hist) => (
                            <tr key={hist._id}>
                              <td className="py-2 px-3 font-medium text-slate-800">
                                {formatLeaveTypeName(hist.leaveType)}
                              </td>
                              <td className="py-2 px-3 text-slate-600">
                                {hist.startDate}
                              </td>
                              <td className="py-2 px-3 text-center font-bold text-slate-700">
                                {hist.daysCount}
                              </td>
                              <td className="py-2 px-3 text-right">
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                    hist.status === "approved"
                                      ? "bg-emerald-50 text-emerald-700"
                                      : hist.status === "rejected"
                                        ? "bg-rose-50 text-rose-700"
                                        : "bg-slate-100 text-slate-600"
                                  }`}
                                >
                                  {hist.status.toUpperCase()}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>

              {/* Drawer Footer Actions */}
              <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex items-center justify-between sticky bottom-0 z-10">
                <button
                  type="button"
                  onClick={handleCloseDrawer}
                  className="px-4 py-2 rounded-md border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Close
                </button>

                {selectedLeave.status === "pending" ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenActionModal("rejected")}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-rose-600 text-xs font-semibold text-white hover:bg-rose-700 transition-colors shadow-2xs cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      <span>Reject Request</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenActionModal("approved")}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-emerald-600 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors shadow-2xs cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Approve Request</span>
                    </button>
                  </div>
                ) : (
                  <span className="text-xs font-semibold text-slate-500">
                    Decision finalized ({selectedLeave.status.toUpperCase()})
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════════ */}
      {/* REVIEW CONFIRMATION & REMARKS MODAL                                   */}
      {/* ═════════════════════════════════════════════════════════════════════ */}
      {reviewModalState.isOpen && selectedLeave && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-2xs animate-in fade-in duration-150">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                {reviewModalState.action === "approved" ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                ) : (
                  <XCircle className="h-5 w-5 text-rose-600" />
                )}
                <span>
                  Confirm Leave{" "}
                  {reviewModalState.action === "approved"
                    ? "Approval"
                    : "Rejection"}
                </span>
              </h3>
              <button
                type="button"
                onClick={() =>
                  setReviewModalState((prev) => ({ ...prev, isOpen: false }))
                }
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="py-4 space-y-3 text-xs text-slate-700">
              <p>
                Are you sure you want to{" "}
                <strong>{reviewModalState.action}</strong> the leave request of{" "}
                <span className="font-bold text-slate-900">
                  {selectedEmpMeta?.name}
                </span>{" "}
                for <strong>{selectedLeave.daysCount} day(s)</strong> (
                {formatLeaveTypeName(selectedLeave.leaveType)})?
              </p>

              <div>
                <label
                  htmlFor="reviewerRemarksInput"
                  className="font-semibold text-slate-800 block mb-1"
                >
                  Reviewer Remarks <span className="text-rose-500">*</span>
                </label>
                <textarea
                  id="reviewerRemarksInput"
                  rows={3}
                  value={reviewModalState.remarks}
                  onChange={(e) =>
                    setReviewModalState((prev) => ({
                      ...prev,
                      remarks: e.target.value,
                      error: null,
                    }))
                  }
                  placeholder={
                    reviewModalState.action === "approved"
                      ? "Enter approval note or leave balance confirmation..."
                      : "Provide a mandatory reason for rejecting this leave request..."
                  }
                  className="w-full rounded-md border border-slate-200 p-2.5 text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 transition-all"
                />
              </div>

              {reviewModalState.error && (
                <div className="rounded bg-rose-50 border border-rose-200 p-2 text-rose-700 text-xs flex items-center gap-1.5">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                  <span>{reviewModalState.error}</span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                disabled={reviewModalState.isSubmitting}
                onClick={() =>
                  setReviewModalState((prev) => ({ ...prev, isOpen: false }))
                }
                className="px-4 py-1.5 rounded-md border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={reviewModalState.isSubmitting}
                onClick={handleConfirmReview}
                className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-md text-xs font-semibold text-white transition-colors cursor-pointer shadow-2xs ${
                  reviewModalState.action === "approved"
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : "bg-rose-600 hover:bg-rose-700"
                }`}
              >
                {reviewModalState.isSubmitting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Processing...</span>
                  </>
                ) : (
                  <span>
                    Confirm{" "}
                    {reviewModalState.action === "approved"
                      ? "Approval"
                      : "Rejection"}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
