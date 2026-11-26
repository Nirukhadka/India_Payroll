"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { type Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Filter,
  Info,
  Loader2,
  Search,
  SlidersHorizontal,
  User,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { AttendanceHeader } from "../attendance-header";

export default function AttendanceExceptionsPage() {
  const { current, workspaces } = useWorkspace();
  const effectiveWorkspaceId = current ?? workspaces[0]?._id;

  // Filters
  const [startDate, setStartDate] = useState("2026-11-01");
  const [endDate, setEndDate] = useState("2026-11-30");
  const [exceptionTypeFilter, setExceptionTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");

  // Drawer state for resolution
  const [selectedException, setSelectedException] = useState<any | null>(null);
  const [resolutionStatus, setResolutionStatus] = useState<"present" | "half_day" | "paid_leave">("present");
  const [resolutionRemarks, setResolutionRemarks] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Queries
  const liveExceptions = useQuery(
    api.attendance.listExceptionsAdmin,
    effectiveWorkspaceId
      ? {
          workspaceId: effectiveWorkspaceId,
          startDate,
          endDate,
          exceptionType: exceptionTypeFilter === "all" ? undefined : exceptionTypeFilter,
          status: statusFilter === "all" ? undefined : statusFilter,
        }
      : "skip",
  );

  const resolveMutation = useMutation(api.attendance.resolveExceptionAdmin);

  // Filtered list by search term
  const filteredExceptions = useMemo(() => {
    if (!liveExceptions) return [];
    return liveExceptions.filter((item) => {
      const matchSearch =
        !searchTerm ||
        item.employeeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.employeeCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.department.toLowerCase().includes(searchTerm.toLowerCase());
      return matchSearch;
    });
  }, [liveExceptions, searchTerm]);

  // Statistics
  const stats = useMemo(() => {
    const total = filteredExceptions.length;
    const unresolved = filteredExceptions.filter((e) => e.status === "unresolved").length;
    const missingIn = filteredExceptions.filter((e) => e.exceptionType === "missing_in").length;
    const missingOut = filteredExceptions.filter((e) => e.exceptionType === "missing_out").length;
    const lateEarly = filteredExceptions.filter(
      (e) => e.exceptionType === "late_in" || e.exceptionType === "early_out",
    ).length;

    return { total, unresolved, missingIn, missingOut, lateEarly };
  }, [filteredExceptions]);

  const handleOpenDrawer = (item: any) => {
    setSelectedException(item);
    setResolutionStatus("present");
    setResolutionRemarks("");
    setSuccessMessage(null);
  };

  const handleResolveSubmit = async () => {
    if (!selectedException || !effectiveWorkspaceId) return;

    if (!resolutionRemarks.trim()) {
      alert("Please provide resolution remarks explaining the correction.");
      return;
    }

    setIsSubmitting(true);
    setSuccessMessage(null);

    try {
      await resolveMutation({
        workspaceId: effectiveWorkspaceId as Id<"workspaces">,
        attendanceId: selectedException.attendanceId as Id<"attendance">,
        correctedStatus: resolutionStatus,
        resolutionReason: resolutionRemarks.trim(),
      });

      setSuccessMessage("Exception resolved successfully.");
      setTimeout(() => {
        setSelectedException(null);
        setSuccessMessage(null);
      }, 1200);
    } catch (err: any) {
      alert(`Resolution failed: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getExceptionBadge = (type: string) => {
    switch (type) {
      case "missing_in":
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-100 text-amber-800">Missing Swipe In</span>;
      case "missing_out":
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-rose-100 text-rose-800">Missing Swipe Out</span>;
      case "late_in":
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-yellow-100 text-yellow-800">Late In</span>;
      case "early_out":
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-orange-100 text-orange-800">Early Out</span>;
      case "single_punch":
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-red-100 text-red-800">Single Punch</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-slate-100 text-slate-800">{type}</span>;
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col font-sans">
      <AttendanceHeader currentTab="exceptions" currentPageTitle="Attendance Exceptions" />

      <main className="flex-1 p-3 sm:p-6 max-w-7xl w-full mx-auto space-y-5">
        {/* Module Title Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-xs">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 bg-amber-50 text-amber-700 rounded-md">
                <AlertTriangle className="w-5 h-5" />
              </span>
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                Attendance Exceptions
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Identify, audit, and resolve biometric swipe anomalies, missing punches, and grace-period deviations.
            </p>
          </div>
        </div>

        {/* 4 Summary Metric Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-xs font-semibold text-slate-500">Total Exceptions</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{stats.total}</div>
            <div className="text-[11px] text-slate-400 mt-1">Within selected range</div>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-xs font-semibold text-amber-600">Unresolved Items</div>
            <div className="text-2xl font-bold text-amber-700 mt-1">{stats.unresolved}</div>
            <div className="text-[11px] text-slate-400 mt-1">Action required</div>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-xs font-semibold text-rose-600">Missing In / Out</div>
            <div className="text-2xl font-bold text-rose-700 mt-1">{stats.missingIn + stats.missingOut}</div>
            <div className="text-[11px] text-slate-400 mt-1">Single biometric taps</div>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-xs font-semibold text-sky-600">Late / Early Departures</div>
            <div className="text-2xl font-bold text-sky-700 mt-1">{stats.lateEarly}</div>
            <div className="text-[11px] text-slate-400 mt-1">Grace deviations</div>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="flex flex-1 flex-wrap items-center gap-3">
            {/* Date Range Inputs */}
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-slate-500 font-medium">From:</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                aria-label="Start Date"
                className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
              <span className="text-slate-500 font-medium">To:</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                aria-label="End Date"
                className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>

            {/* Exception Type Filter */}
            <div className="w-full sm:w-44">
              <select
                value={exceptionTypeFilter}
                onChange={(e) => setExceptionTypeFilter(e.target.value)}
                aria-label="Exception Type Filter"
                className="w-full px-3 py-1.5 text-xs sm:text-sm border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              >
                <option value="all">All Exception Types</option>
                <option value="missing_in">Missing Swipe In</option>
                <option value="missing_out">Missing Swipe Out</option>
                <option value="late_in">Late In</option>
                <option value="early_out">Early Out</option>
                <option value="single_punch">Single Punch</option>
              </select>
            </div>

            {/* Status Filter */}
            <div className="w-full sm:w-36">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Resolution Status Filter"
                className="w-full px-3 py-1.5 text-xs sm:text-sm border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              >
                <option value="all">All Statuses</option>
                <option value="unresolved">Unresolved</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>

            {/* Search */}
            <div className="relative w-full sm:w-48">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search employee..."
                className="w-full pl-9 pr-3 py-1.5 text-xs sm:text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>
          </div>
        </div>

        {/* Exceptions Table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold text-xs">
                  <th className="py-3 px-4">Employee</th>
                  <th className="py-3 px-3">Date</th>
                  <th className="py-3 px-3">Exception Type</th>
                  <th className="py-3 px-3">Shift</th>
                  <th className="py-3 px-3">Recorded Punches</th>
                  <th className="py-3 px-3">Details</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {liveExceptions === undefined ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      <div className="flex items-center justify-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
                        <span>Loading attendance exceptions...</span>
                      </div>
                    </td>
                  </tr>
                ) : filteredExceptions.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      <div className="flex flex-col items-center justify-center gap-1.5">
                        <CheckCircle2 className="w-6 h-6 text-emerald-500" />
                        <span className="font-semibold text-slate-700">No attendance exceptions found!</span>
                        <span className="text-xs text-slate-400">All biometric punches and shift records are in order.</span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredExceptions.map((item) => (
                    <tr key={item._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        <div>{item.employeeName}</div>
                        <div className="text-[11px] text-slate-400 font-normal">
                          {item.employeeCode} • {item.department}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-700 whitespace-nowrap">{item.date}</td>
                      <td className="py-3 px-3">{getExceptionBadge(item.exceptionType)}</td>
                      <td className="py-3 px-3 text-slate-600 font-medium">{item.scheduledShift}</td>
                      <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                        In: <span className="font-semibold text-slate-800">{item.checkInTime || "--:--"}</span> • Out:{" "}
                        <span className="font-semibold text-slate-800">{item.checkOutTime || "--:--"}</span>
                      </td>
                      <td className="py-3 px-3 text-slate-600 text-xs">{item.details}</td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${
                            item.status === "resolved"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-amber-50 text-amber-700 border border-amber-200"
                          }`}
                        >
                          {item.status === "resolved" ? "Resolved" : "Unresolved"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => handleOpenDrawer(item)}
                          className="px-3 py-1 text-xs font-semibold rounded bg-sky-50 text-sky-700 hover:bg-sky-100 transition-colors"
                        >
                          Review & Resolve
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Resolution Slide-over Drawer / Modal */}
        {selectedException && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
            <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 bg-amber-50 text-amber-700 rounded-md">
                    <AlertTriangle className="w-5 h-5" />
                  </span>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Resolve Attendance Exception</h3>
                    <p className="text-xs text-slate-500">{selectedException.date}</p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedException(null)}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Exception Details Card */}
              <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200/80 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Employee:</span>
                  <span className="font-semibold text-slate-800">
                    {selectedException.employeeName} ({selectedException.employeeCode})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Department:</span>
                  <span className="font-medium text-slate-700">{selectedException.department}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Exception:</span>
                  <span className="font-bold text-rose-700">{selectedException.details}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Recorded Punches:</span>
                  <span className="font-medium text-slate-700">
                    In: {selectedException.checkInTime || "Missing"} | Out: {selectedException.checkOutTime || "Missing"}
                  </span>
                </div>
              </div>

              {/* Resolution Form */}
              <div className="space-y-3">
                <label className="block text-xs font-semibold text-slate-700">Set Reconciled Status</label>
                <select
                  value={resolutionStatus}
                  onChange={(e) => setResolutionStatus(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-200 rounded-lg bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                >
                  <option value="present">Mark as Present (Regularized full day)</option>
                  <option value="half_day">Mark as Half Day</option>
                  <option value="paid_leave">Convert to Paid Leave</option>
                </select>

                <label className="block text-xs font-semibold text-slate-700 pt-1">
                  Resolution Remarks & Audit Justification <span className="text-rose-500">*</span>
                </label>
                <textarea
                  value={resolutionRemarks}
                  onChange={(e) => setResolutionRemarks(e.target.value)}
                  placeholder="Explain why this exception is being regularized (e.g. Employee verified on site by manager)..."
                  rows={3}
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                />
              </div>

              {successMessage && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs flex items-center gap-2">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{successMessage}</span>
                </div>
              )}

              {/* Actions */}
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedException(null)}
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleResolveSubmit}
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Submit Resolution</span>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
