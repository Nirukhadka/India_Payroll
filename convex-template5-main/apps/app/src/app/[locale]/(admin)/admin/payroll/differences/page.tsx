"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import {
  AlertCircle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  DollarSign,
  FileCheck2,
  Filter,
  Info,
  Loader2,
  Search,
  SlidersHorizontal,
  TrendingDown,
  TrendingUp,
  User,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { PayrollHeader } from "../payroll-header";

export default function PayrollDifferencesPage() {
  const { current, workspaces } = useWorkspace();
  const effectiveWorkspaceId = current ?? workspaces[0]?._id;

  const [currentPeriod, setCurrentPeriod] = useState("2026-11");
  const [previousPeriod, setPreviousPeriod] = useState("2026-10");
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");

  const diffData = useQuery(
    api.payrollGovernance.getPayrollDifferences,
    effectiveWorkspaceId
      ? {
          workspaceId: effectiveWorkspaceId,
          currentPeriod,
          previousPeriod,
        }
      : "skip",
  );

  const departments = useMemo(() => {
    const set = new Set<string>();
    (diffData?.differences ?? []).forEach((d) => {
      if (d.department) set.add(d.department);
    });
    return Array.from(set).sort();
  }, [diffData]);

  const filteredDiffs = useMemo(() => {
    if (!diffData?.differences) return [];
    return diffData.differences.filter((item) => {
      const matchDept =
        departmentFilter === "all" || item.department === departmentFilter;
      const term = searchTerm.toLowerCase();
      const matchSearch =
        !searchTerm ||
        item.employeeName.toLowerCase().includes(term) ||
        item.employeeCode.toLowerCase().includes(term) ||
        item.differenceReason.toLowerCase().includes(term);
      return matchDept && matchSearch;
    });
  }, [diffData, departmentFilter, searchTerm]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col font-sans">
      <PayrollHeader
        currentTab="verify"
        currentSubTitle="Verification & Differences"
      />

      <main className="flex-1 p-3 sm:p-6 max-w-7xl w-full mx-auto space-y-5">
        {/* Module Title Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-xs">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 bg-sky-50 text-sky-700 rounded-md">
                <SlidersHorizontal className="w-5 h-5" />
              </span>
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                Payroll Variance & Difference Analysis
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Audit month-over-month payroll discrepancies, salary revisions,
              variable pay deltas, and attendance LOP fluctuations.
            </p>
          </div>

          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs">
            <span className="text-slate-500 font-medium">Compare:</span>
            <span className="font-bold text-slate-800">{previousPeriod}</span>
            <span className="text-slate-400">&rarr;</span>
            <span className="font-bold text-sky-700">{currentPeriod}</span>
          </div>
        </div>

        {/* 4 Summary Variance Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-xs font-semibold text-slate-500">
              Employees with Variance
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-1">
              {diffData?.totalEmployeesWithDiff ?? "--"}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Net pay change detected
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-xs font-semibold text-slate-600">
              Total Gross Variance
            </div>
            <div
              className={`text-2xl font-bold mt-1 flex items-center gap-1 ${
                (diffData?.totalGrossDiff ?? 0) >= 0
                  ? "text-emerald-700"
                  : "text-rose-700"
              }`}
            >
              {(diffData?.totalGrossDiff ?? 0) >= 0 ? "+" : ""}₹
              {(diffData?.totalGrossDiff ?? 0).toLocaleString("en-IN")}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Month-over-month earnings
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-xs font-semibold text-slate-600">
              Total Deduction Variance
            </div>
            <div className="text-2xl font-bold text-amber-700 mt-1">
              ₹{(diffData?.totalDeductionDiff ?? 0).toLocaleString("en-IN")}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Statutory and LOP adjustments
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-xs font-semibold text-slate-600">
              Net Payout Delta
            </div>
            <div
              className={`text-2xl font-bold mt-1 ${
                (diffData?.totalNetDiff ?? 0) >= 0
                  ? "text-sky-700"
                  : "text-rose-700"
              }`}
            >
              {(diffData?.totalNetDiff ?? 0) >= 0 ? "+" : ""}₹
              {(diffData?.totalNetDiff ?? 0).toLocaleString("en-IN")}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Net cash outflow difference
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
                placeholder="Search employee, reason..."
                className="w-full pl-9 pr-3 py-1.5 text-xs sm:text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>

            <div className="w-full sm:w-44">
              <select
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                aria-label="Department Filter"
                className="w-full px-3 py-1.5 text-xs sm:text-sm border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              >
                <option value="all">
                  All Departments ({departments.length})
                </option>
                {departments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="text-xs text-slate-500">
            Showing {filteredDiffs.length} employee variances
          </div>
        </div>

        {/* Difference Table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold text-xs">
                  <th className="py-3 px-4">Employee</th>
                  <th className="py-3 px-3 text-right">Prev Gross</th>
                  <th className="py-3 px-3 text-right">Curr Gross</th>
                  <th className="py-3 px-3 text-right">Gross Diff</th>
                  <th className="py-3 px-3 text-right">Prev Net</th>
                  <th className="py-3 px-3 text-right">Curr Net</th>
                  <th className="py-3 px-3 text-right">Net Diff</th>
                  <th className="py-3 px-4">Variance Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {diffData === undefined ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="py-12 text-center text-slate-400"
                    >
                      <div className="flex items-center justify-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
                        <span>Calculating payroll differences...</span>
                      </div>
                    </td>
                  </tr>
                ) : filteredDiffs.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="py-12 text-center text-slate-400"
                    >
                      <div className="flex flex-col items-center justify-center gap-1.5">
                        <CheckCircle2 className="w-6 h-6 text-emerald-500" />
                        <span className="font-semibold text-slate-700">
                          No payroll variances detected!
                        </span>
                        <span className="text-xs text-slate-400">
                          Payroll calculations perfectly match the comparison
                          baseline period.
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredDiffs.map((d) => (
                    <tr
                      key={d.employeeId}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        <div>{d.employeeName}</div>
                        <div className="text-[11px] text-slate-400 font-normal">
                          {d.employeeCode} • {d.department}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right text-slate-600">
                        ₹{d.previousGross.toLocaleString("en-IN")}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-slate-900">
                        ₹{d.currentGross.toLocaleString("en-IN")}
                      </td>
                      <td
                        className={`py-3 px-3 text-right font-bold ${
                          d.grossDiff > 0
                            ? "text-emerald-700"
                            : d.grossDiff < 0
                              ? "text-rose-700"
                              : "text-slate-500"
                        }`}
                      >
                        {d.grossDiff > 0 ? "+" : ""}₹
                        {d.grossDiff.toLocaleString("en-IN")}
                      </td>
                      <td className="py-3 px-3 text-right text-slate-600">
                        ₹{d.previousNet.toLocaleString("en-IN")}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-slate-900">
                        ₹{d.currentNet.toLocaleString("en-IN")}
                      </td>
                      <td
                        className={`py-3 px-3 text-right font-bold ${
                          d.netDiff > 0
                            ? "text-emerald-700"
                            : d.netDiff < 0
                              ? "text-rose-700"
                              : "text-slate-500"
                        }`}
                      >
                        {d.netDiff > 0 ? "+" : ""}₹
                        {d.netDiff.toLocaleString("en-IN")}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        {d.differenceReason}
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
