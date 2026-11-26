"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  History,
  Info,
  Loader2,
  Lock,
  RotateCcw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Unlock,
  User,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { PayrollHeader } from "../payroll-header";

export default function PayrollGovernancePage() {
  const { current, workspaces } = useWorkspace();
  const effectiveWorkspaceId = current ?? workspaces[0]?._id;

  const [periodMonth, setPeriodMonth] = useState("2026-11");
  const [auditReason, setAuditReason] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Queries
  const governance = useQuery(
    api.payrollGovernance.getPayrollGovernanceState,
    effectiveWorkspaceId
      ? { workspaceId: effectiveWorkspaceId, periodMonth }
      : "skip",
  );

  const auditHistory = useQuery(
    api.payrollGovernance.listPayrollGovernanceAudit,
    effectiveWorkspaceId
      ? { workspaceId: effectiveWorkspaceId, periodMonth }
      : "skip",
  );

  // Mutation
  const updateControl = useMutation(
    api.payrollGovernance.updatePayrollGovernanceControl,
  );

  const handleToggleControl = async (
    field:
      | "payrollInputsLocked"
      | "payrollLocked"
      | "employeeViewReleased"
      | "itStatementReleased",
    currentVal: boolean,
  ) => {
    if (!effectiveWorkspaceId) return;

    const actionText = !currentVal ? "enable" : "disable";
    const promptReason = prompt(
      `Confirm ${actionText} for ${field.replace(/([A-Z])/g, " $1")}. Enter administrative justification:`,
    );

    if (!promptReason || !promptReason.trim()) {
      alert("An audit reason is required for governance actions.");
      return;
    }

    setIsUpdating(true);
    setSuccessMsg(null);

    try {
      await updateControl({
        workspaceId: effectiveWorkspaceId,
        periodMonth,
        field,
        value: !currentVal,
        reason: promptReason.trim(),
      });

      setSuccessMsg("Governance control updated successfully.");
      setTimeout(() => setSuccessMsg(null), 1500);
    } catch (err: unknown) {
      alert(`Action failed: ${(err as Error).message}`);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col font-sans">
      <PayrollHeader
        currentTab="publishedinfo"
        currentSubTitle="Payroll Governance & Audit"
      />

      <main className="flex-1 p-3 sm:p-6 max-w-7xl w-full mx-auto space-y-6">
        {/* Module Title Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-xs">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 bg-sky-50 text-sky-700 rounded-md">
                <ShieldCheck className="w-5 h-5" />
              </span>
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                Payroll Governance & Audit Console
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Enforce enterprise input locks, process closures, employee payslip
              release controls, and inspect immutable audit logs.
            </p>
          </div>

          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs">
            <span className="text-slate-500 font-medium">
              Governance Period:
            </span>
            <select
              value={periodMonth}
              onChange={(e) => setPeriodMonth(e.target.value)}
              className="bg-transparent font-bold text-slate-800 outline-none cursor-pointer"
            >
              <option value="2026-11">November 2026</option>
              <option value="2026-10">October 2026</option>
              <option value="2026-09">September 2026</option>
            </select>
          </div>
        </div>

        {/* 4 Governance Control Action Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Payroll Inputs Lock */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  1. Inputs Lock
                </span>
                {governance?.payrollInputsLocked ? (
                  <Lock className="w-4 h-4 text-amber-600" />
                ) : (
                  <Unlock className="w-4 h-4 text-emerald-600" />
                )}
              </div>
              <div className="text-lg font-bold text-slate-900 mt-2">
                {governance?.payrollInputsLocked
                  ? "Inputs Locked"
                  : "Inputs Open"}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {governance?.payrollInputsLocked
                  ? "Modifications to variable pay, bonuses, and ad-hoc inputs are prevented."
                  : "Admins can enter or edit variable pay and salary inputs."}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                handleToggleControl(
                  "payrollInputsLocked",
                  governance?.payrollInputsLocked ?? false,
                )
              }
              disabled={isUpdating}
              className={`w-full py-2 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
                governance?.payrollInputsLocked
                  ? "bg-slate-100 text-slate-800 hover:bg-slate-200"
                  : "bg-amber-600 text-white hover:bg-amber-700"
              }`}
            >
              {governance?.payrollInputsLocked
                ? "Unlock Inputs"
                : "Lock Inputs"}
            </button>
          </div>

          {/* Card 2: Processing Lock */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  2. Processing Lock
                </span>
                {governance?.payrollLocked ? (
                  <ShieldAlert className="w-4 h-4 text-rose-600" />
                ) : (
                  <ShieldCheck className="w-4 h-4 text-sky-600" />
                )}
              </div>
              <div className="text-lg font-bold text-slate-900 mt-2">
                {governance?.payrollLocked
                  ? "Processing Locked"
                  : "Processing Open"}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {governance?.payrollLocked
                  ? "Monthly payroll execution and calculation is sealed."
                  : "Authorized administrators can run and recalculate payroll."}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                handleToggleControl(
                  "payrollLocked",
                  governance?.payrollLocked ?? false,
                )
              }
              disabled={isUpdating}
              className={`w-full py-2 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
                governance?.payrollLocked
                  ? "bg-slate-100 text-slate-800 hover:bg-slate-200"
                  : "bg-rose-600 text-white hover:bg-rose-700"
              }`}
            >
              {governance?.payrollLocked
                ? "Unlock Processing"
                : "Lock Processing"}
            </button>
          </div>

          {/* Card 3: Employee Payslip Release */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  3. Employee Payslips
                </span>
                {governance?.employeeViewReleased ? (
                  <Eye className="w-4 h-4 text-emerald-600" />
                ) : (
                  <EyeOff className="w-4 h-4 text-amber-600" />
                )}
              </div>
              <div className="text-lg font-bold text-slate-900 mt-2">
                {governance?.employeeViewReleased
                  ? "Payslips Released"
                  : "Payslips On Hold"}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {governance?.employeeViewReleased
                  ? "Employees can view and download their monthly payslips in ESS."
                  : "Payslips are hidden from all employee ESS portals."}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                handleToggleControl(
                  "employeeViewReleased",
                  governance?.employeeViewReleased ?? false,
                )
              }
              disabled={isUpdating}
              className={`w-full py-2 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
                governance?.employeeViewReleased
                  ? "bg-amber-100 text-amber-800 hover:bg-amber-200"
                  : "bg-emerald-600 text-white hover:bg-emerald-700"
              }`}
            >
              {governance?.employeeViewReleased
                ? "Hold Payslip Visibility"
                : "Release to Employees"}
            </button>
          </div>

          {/* Card 4: IT Statements */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  4. IT Statements
                </span>
                {governance?.itStatementReleased ? (
                  <Eye className="w-4 h-4 text-emerald-600" />
                ) : (
                  <EyeOff className="w-4 h-4 text-slate-400" />
                )}
              </div>
              <div className="text-lg font-bold text-slate-900 mt-2">
                {governance?.itStatementReleased
                  ? "Statements Released"
                  : "Statements On Hold"}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {governance?.itStatementReleased
                  ? "Annual income tax projection statements are visible to employees."
                  : "IT statements remain restricted for administrator review."}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                handleToggleControl(
                  "itStatementReleased",
                  governance?.itStatementReleased ?? false,
                )
              }
              disabled={isUpdating}
              className={`w-full py-2 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
                governance?.itStatementReleased
                  ? "bg-amber-100 text-amber-800 hover:bg-amber-200"
                  : "bg-sky-600 text-white hover:bg-sky-700"
              }`}
            >
              {governance?.itStatementReleased
                ? "Hold IT Statements"
                : "Release IT Statements"}
            </button>
          </div>
        </div>

        {/* Audit History Table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-slate-500" />
              <h3 className="text-sm font-bold text-slate-900">
                Immutable Governance & Audit Trail
              </h3>
            </div>
            <span className="text-xs text-slate-400">
              {auditHistory?.length ?? 0} events recorded
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold text-xs">
                  <th className="py-3 px-4">Event</th>
                  <th className="py-3 px-3">Period</th>
                  <th className="py-3 px-3">Employee Affected</th>
                  <th className="py-3 px-3">Administrator</th>
                  <th className="py-3 px-3">Timestamp</th>
                  <th className="py-3 px-4">Reason & Justification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {auditHistory === undefined ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-12 text-center text-slate-400"
                    >
                      <div className="flex items-center justify-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
                        <span>Loading audit logs...</span>
                      </div>
                    </td>
                  </tr>
                ) : auditHistory.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-12 text-center text-slate-400"
                    >
                      No governance events recorded yet for this period.
                    </td>
                  </tr>
                ) : (
                  auditHistory.map((log) => (
                    <tr
                      key={log._id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-slate-100 text-slate-800">
                          {log.event}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-700 font-medium whitespace-nowrap">
                        {log.periodMonth}
                      </td>
                      <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                        {log.employeeName || "--"}
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-800">
                        {log.actorName}
                      </td>
                      <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                        {new Date(log.timestamp).toLocaleString("en-IN", {
                          timeZone: "Asia/Kolkata",
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </td>
                      <td
                        className="py-3 px-4 text-slate-600 text-xs max-w-sm truncate"
                        title={log.reason}
                      >
                        {log.reason}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
