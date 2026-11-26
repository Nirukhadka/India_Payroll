"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  FileWarning,
  Filter,
  Info,
  Loader2,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  User,
  Users,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { PayrollHeader } from "../../payroll-header";

export default function PayrollInputValidationPage() {
  const { current, workspaces } = useWorkspace();
  const effectiveWorkspaceId = current ?? workspaces[0]?._id;

  const [periodMonth, setPeriodMonth] = useState("2026-11");
  const [severityFilter, setSeverityFilter] = useState<
    "all" | "blocking" | "warning"
  >("all");
  const [searchTerm, setSearchTerm] = useState("");

  const validation = useQuery(
    api.payrollGovernance.getPayrollValidationReport,
    effectiveWorkspaceId
      ? { workspaceId: effectiveWorkspaceId, periodMonth }
      : "skip",
  );

  const filteredItems = useMemo(() => {
    if (!validation?.items) return [];
    return validation.items.filter((item) => {
      const matchSeverity =
        severityFilter === "all" || item.severity === severityFilter;
      const term = searchTerm.toLowerCase();
      const matchSearch =
        !searchTerm ||
        item.employeeName.toLowerCase().includes(term) ||
        item.employeeCode.toLowerCase().includes(term) ||
        item.message.toLowerCase().includes(term);
      return matchSeverity && matchSearch;
    });
  }, [validation, severityFilter, searchTerm]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col font-sans">
      <PayrollHeader
        currentTab="inputs"
        currentSubTitle="Input Validation & Readiness"
      />

      <main className="flex-1 p-3 sm:p-6 max-w-7xl w-full mx-auto space-y-5">
        {/* Module Title Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-xs">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 bg-sky-50 text-sky-700 rounded-md">
                <FileCheck2 className="w-5 h-5" />
              </span>
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                Payroll Input Validation & Pre-Flight Readiness
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Automated pre-payroll audit scanning salary structures, bank
              accounts, statutory parameters, and attendance dependencies.
            </p>
          </div>

          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs">
            <span className="text-slate-500 font-medium">Audit Period:</span>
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

        {/* 6 High-Level Audit Metric Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-[11px] font-semibold text-slate-500">
              Workforce
            </div>
            <div className="text-xl font-bold text-slate-900 mt-1">
              {validation?.totalEmployees ?? "--"}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              Active in period
            </div>
          </div>
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-[11px] font-semibold text-emerald-600">
              Valid Inputs
            </div>
            <div className="text-xl font-bold text-emerald-700 mt-1">
              {validation?.validInputsCount ?? "--"}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              Approved inputs
            </div>
          </div>
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-[11px] font-semibold text-amber-600">
              Pending Inputs
            </div>
            <div className="text-xl font-bold text-amber-700 mt-1">
              {validation?.pendingInputsCount ?? "--"}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              Draft or unapproved
            </div>
          </div>
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-[11px] font-semibold text-rose-600">
              Blocking Errors
            </div>
            <div className="text-xl font-bold text-rose-700 mt-1">
              {validation?.validationErrorsCount ?? "--"}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              Halts processing
            </div>
          </div>
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-[11px] font-semibold text-yellow-600">
              Warnings
            </div>
            <div className="text-xl font-bold text-yellow-700 mt-1">
              {validation?.warningsCount ?? "--"}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              Non-blocking gaps
            </div>
          </div>
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-[11px] font-semibold text-slate-700">
              Blocked Employees
            </div>
            <div className="text-xl font-bold text-rose-700 mt-1">
              {validation?.blockedEmployeesCount ?? "--"}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              Excluded from run
            </div>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex flex-1 items-center gap-3 w-full sm:w-auto">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search employee, issue..."
                className="w-full pl-9 pr-3 py-1.5 text-xs sm:text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>

            <div className="flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs">
              <button
                type="button"
                onClick={() => setSeverityFilter("all")}
                className={`px-3 py-1 font-semibold rounded ${
                  severityFilter === "all"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600"
                }`}
              >
                All Issues ({validation?.items?.length ?? 0})
              </button>
              <button
                type="button"
                onClick={() => setSeverityFilter("blocking")}
                className={`px-3 py-1 font-semibold rounded ${
                  severityFilter === "blocking"
                    ? "bg-white text-rose-700 shadow-xs"
                    : "text-slate-600"
                }`}
              >
                Errors ({validation?.validationErrorsCount ?? 0})
              </button>
              <button
                type="button"
                onClick={() => setSeverityFilter("warning")}
                className={`px-3 py-1 font-semibold rounded ${
                  severityFilter === "warning"
                    ? "bg-white text-yellow-700 shadow-xs"
                    : "text-slate-600"
                }`}
              >
                Warnings ({validation?.warningsCount ?? 0})
              </button>
            </div>
          </div>

          <Link
            href="/admin/payroll/process"
            className="px-4 py-2 text-xs font-semibold bg-sky-600 text-white hover:bg-sky-700 rounded-lg transition-colors flex items-center gap-1.5 self-end sm:self-auto"
          >
            <span>Proceed to Processing</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Validation Issues Table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold text-xs">
                  <th className="py-3 px-4">Severity</th>
                  <th className="py-3 px-3">Employee</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">Validation Message</th>
                  <th className="py-3 px-4 text-right">Correction Route</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {validation === undefined ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-12 text-center text-slate-400"
                    >
                      <div className="flex items-center justify-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
                        <span>Running pre-payroll validation checks...</span>
                      </div>
                    </td>
                  </tr>
                ) : filteredItems.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-12 text-center text-slate-400"
                    >
                      <div className="flex flex-col items-center justify-center gap-1.5">
                        <CheckCircle2 className="w-6 h-6 text-emerald-500" />
                        <span className="font-semibold text-slate-700">
                          No validation issues detected!
                        </span>
                        <span className="text-xs text-slate-400">
                          All active employees have valid salary structures,
                          bank parameters, and reconciled attendance.
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredItems.map((item, idx) => (
                    <tr
                      key={`${item.employeeId}-${idx}`}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold ${
                            item.severity === "blocking"
                              ? "bg-rose-50 text-rose-700 border border-rose-200"
                              : "bg-amber-50 text-amber-700 border border-amber-200"
                          }`}
                        >
                          {item.severity === "blocking"
                            ? "BLOCKING ERROR"
                            : "WARNING"}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-900">
                        <div>{item.employeeName}</div>
                        <div className="text-[11px] text-slate-400 font-normal">
                          {item.employeeCode} • {item.department}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-medium text-slate-800">
                        {item.category.replace("_", " ")}
                      </td>
                      <td className="py-3 px-3 text-slate-600 text-xs">
                        {item.message}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Link
                          href={item.correctionAction}
                          className="px-3 py-1 text-xs font-semibold rounded bg-sky-50 text-sky-700 hover:bg-sky-100 transition-colors inline-block"
                        >
                          Fix Issue &rarr;
                        </Link>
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
