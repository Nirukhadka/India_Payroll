"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { type Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Download,
  FileCheck,
  History,
  Info,
  Loader2,
  Play,
  RotateCcw,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { AttendanceHeader } from "../attendance-header";

export default function AttendanceProcessingPage() {
  const { current, workspaces } = useWorkspace();
  const effectiveWorkspaceId = current ?? workspaces[0]?._id;

  // Selected period month (YYYY-MM)
  const [periodMonth, setPeriodMonth] = useState("2026-11");
  const [processingNotes, setProcessingNotes] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionResult, setExecutionResult] = useState<any | null>(null);

  // Queries
  const overview = useQuery(
    api.attendance.getProcessingOverview,
    effectiveWorkspaceId
      ? {
          workspaceId: effectiveWorkspaceId,
          periodMonth,
        }
      : "skip",
  );

  const executeMutation = useMutation(api.attendance.executeAttendanceProcessing);

  const handleStartProcessing = async () => {
    if (!effectiveWorkspaceId) return;

    setIsExecuting(true);
    setExecutionResult(null);

    try {
      const res = await executeMutation({
        workspaceId: effectiveWorkspaceId as Id<"workspaces">,
        periodMonth,
        notes: processingNotes.trim() || undefined,
      });

      setExecutionResult(res);
      setTimeout(() => {
        setIsModalOpen(false);
        setExecutionResult(null);
      }, 1500);
    } catch (err: any) {
      alert(`Processing execution failed: ${err.message}`);
    } finally {
      setIsExecuting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col font-sans">
      <AttendanceHeader currentTab="processing" currentPageTitle="Attendance Processing" />

      <main className="flex-1 p-3 sm:p-6 max-w-7xl w-full mx-auto space-y-6">
        {/* Module Title & Month Selection Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-xs">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 bg-sky-50 text-sky-700 rounded-md">
                <FileCheck className="w-5 h-5" />
              </span>
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                Attendance Processing & Period Closure
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Reconcile shift records, calculate final payable days, audit missing punches, and lock attendance for payroll inputs.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs">
              <span className="text-slate-500 font-medium">Processing Month:</span>
              <select
                value={periodMonth}
                onChange={(e) => setPeriodMonth(e.target.value)}
                aria-label="Processing Period Month"
                className="bg-transparent font-bold text-slate-800 outline-none cursor-pointer"
              >
                <option value="2026-11">November 2026</option>
                <option value="2026-10">October 2026</option>
                <option value="2026-09">September 2026</option>
              </select>
            </div>

            <button
              onClick={() => setIsModalOpen(true)}
              className="px-4 py-2 text-xs font-semibold bg-sky-600 text-white hover:bg-sky-700 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
            >
              <Play className="w-3.5 h-3.5 fill-white" />
              <span>Execute Processing</span>
            </button>
          </div>
        </div>

        {/* Readiness Checklist & Metric Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Total Active Workforce</span>
              <Users className="w-4 h-4 text-slate-400" />
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-2">
              {overview?.totalActiveEmployees ?? "--"}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">Eligible for attendance roll-up</div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-emerald-600">Reconciled / Processed</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="text-2xl font-bold text-emerald-700 mt-2">
              {overview?.processedEmployees ?? "--"}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">Employees with complete punch cycles</div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-rose-600">Missing Biometric Punches</span>
              <AlertCircle className="w-4 h-4 text-rose-500" />
            </div>
            <div className="text-2xl font-bold text-rose-700 mt-2">
              {overview?.missingPunchExceptions ?? "--"}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">Single swipe anomalies detected</div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-amber-600">Pending Regularizations</span>
              <Clock className="w-4 h-4 text-amber-500" />
            </div>
            <div className="text-2xl font-bold text-amber-700 mt-2">
              {overview?.unresolvedRegularizations ?? "--"}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">Awaiting manager approval</div>
          </div>
        </div>

        {/* Readiness Checklist Banner */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center gap-2 mb-3">
            <ShieldCheck className="w-5 h-5 text-sky-600" />
            <h2 className="text-sm font-bold text-slate-900">Payroll Integration Readiness Checklist</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-slate-800 block">Shift Roster Configured</span>
                <span className="text-slate-500 text-[11px]">All active employees assigned to standard or custom shifts.</span>
              </div>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-start gap-2.5">
              {(overview?.missingPunchExceptions ?? 0) === 0 ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              )}
              <div>
                <span className="font-semibold text-slate-800 block">Biometric Exceptions Audited</span>
                <span className="text-slate-500 text-[11px]">
                  {overview?.missingPunchExceptions ?? 0} missing punch records remain in this period.
                </span>
              </div>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-start gap-2.5">
              {(overview?.unresolvedRegularizations ?? 0) === 0 ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              )}
              <div>
                <span className="font-semibold text-slate-800 block">Regularizations Cleared</span>
                <span className="text-slate-500 text-[11px]">
                  {overview?.unresolvedRegularizations ?? 0} requests pending manager / admin review.
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Execution History Table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-slate-500" />
              <h3 className="text-sm font-bold text-slate-900">Attendance Processing Execution Logs</h3>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold text-xs">
                  <th className="py-3 px-4">Period</th>
                  <th className="py-3 px-3">Date Range</th>
                  <th className="py-3 px-3">Total Employees</th>
                  <th className="py-3 px-3">Processed</th>
                  <th className="py-3 px-3">Exceptions Found</th>
                  <th className="py-3 px-3">Execution Timestamp</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-4">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {overview === undefined ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      <div className="flex items-center justify-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
                        <span>Loading processing logs...</span>
                      </div>
                    </td>
                  </tr>
                ) : (overview.recentRuns?.length ?? 0) === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      No attendance processing runs executed yet. Click "Execute Processing" to start.
                    </td>
                  </tr>
                ) : (
                  overview.recentRuns.map((run: any) => (
                    <tr key={run._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-bold text-slate-900">{run.periodMonth}</td>
                      <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                        {run.startDate} to {run.endDate}
                      </td>
                      <td className="py-3 px-3 text-slate-800 font-semibold">{run.totalEmployees}</td>
                      <td className="py-3 px-3 text-emerald-700 font-semibold">{run.processedCount}</td>
                      <td className="py-3 px-3 text-amber-700 font-semibold">{run.exceptionsFound}</td>
                      <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                        {new Date(run.startedAt).toLocaleString("en-IN", {
                          timeZone: "Asia/Kolkata",
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${
                            run.status === "completed"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : run.status === "in_progress"
                              ? "bg-sky-50 text-sky-700 border border-sky-200"
                              : "bg-rose-50 text-rose-700 border border-rose-200"
                          }`}
                        >
                          {run.status?.toUpperCase()}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-500 text-xs max-w-xs truncate">{run.notes}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Processing Execution Confirmation Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
            <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 bg-sky-50 text-sky-700 rounded-md">
                    <FileCheck className="w-5 h-5" />
                  </span>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Execute Attendance Processing</h3>
                    <p className="text-xs text-slate-500">Period: {periodMonth}</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Scope Overview */}
              <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Active Workforce Count:</span>
                  <span className="font-semibold text-slate-800">{overview?.totalActiveEmployees ?? 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Missing Swipe Punches:</span>
                  <span className="font-semibold text-rose-700">{overview?.missingPunchExceptions ?? 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Unresolved Regularizations:</span>
                  <span className="font-semibold text-amber-700">{overview?.unresolvedRegularizations ?? 0}</span>
                </div>
                <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-200">
                  Execution calculates total present days, half days, paid leaves, and loss of pay (LOP) for all active employees.
                </div>
              </div>

              {/* Notes */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">Execution Remarks</label>
                <input
                  type="text"
                  value={processingNotes}
                  onChange={(e) => setProcessingNotes(e.target.value)}
                  placeholder="e.g. Monthly cut-off closure before payroll cycle"
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                />
              </div>

              {executionResult && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs flex items-center gap-2">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>
                    Successfully processed {executionResult.totalEmployees} employees with {executionResult.exceptionsFound} exceptions audited.
                  </span>
                </div>
              )}

              {/* Modal Buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={isExecuting}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleStartProcessing}
                  disabled={isExecuting}
                  className="px-4 py-2 text-xs font-semibold bg-sky-600 text-white hover:bg-sky-700 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs disabled:opacity-50"
                >
                  {isExecuting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Processing...</span>
                    </>
                  ) : (
                    <span>Confirm & Run</span>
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
