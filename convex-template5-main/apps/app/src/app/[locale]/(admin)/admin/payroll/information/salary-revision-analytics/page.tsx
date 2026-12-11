"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { Download } from "lucide-react";
import { useMemo, useState } from "react";
import { PayrollHeader } from "../../payroll-header";
import { buildSalaryRevisionCsv, paginateAnalyticsRows } from "./analytics-utils";

export default function SalaryRevisionAnalyticsPage() {
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;

  const employees = useQuery(
    api.employees.list,
    workspaceId ? { workspaceId } : "skip",
  );

  const [monthsRange, setMonthsRange] = useState(12);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const rows = useMemo(() => {
    const list = (employees ?? []).filter((e) => e.status === "active");
    return list.map((e, idx) => {
      const joiningMs = e.joiningDate ? new Date(e.joiningDate).getTime() : Date.now();
      const monthsSinceJoining = Math.max(
        0,
        Math.floor((Date.now() - joiningMs) / (30 * 24 * 60 * 60 * 1000)),
      );
      return {
        index: idx + 1,
        empNo: e.employeeIdNumber ?? e._id.slice(-6).toUpperCase(),
        name: `${e.firstName} ${e.lastName}`,
        experience: `${monthsSinceJoining}m`,
        designation: e.designation ?? "Associate",
        department: e.department ?? "General",
        revisedSalary: 0,
        priorSalary: 0,
        difference: 0,
        percent: 0,
        monthsSinceRevision: monthsSinceJoining,
      };
    }).filter((r) => r.monthsSinceRevision >= 1 && r.monthsSinceRevision <= monthsRange);
  }, [employees, monthsRange]);

  const longestRevision = useMemo(
    () => (rows.length === 0 ? 0 : Math.max(...rows.map((r) => r.monthsSinceRevision))),
    [rows],
  );
  const medianRevision = useMemo(() => {
    if (rows.length === 0) return 0;
    const sorted = [...rows.map((r) => r.monthsSinceRevision)].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted[mid] ?? 0;
  }, [rows]);

  const { pagedRows, totalPages } = paginateAnalyticsRows(rows, page, pageSize);

  const handleExportCsv = () => {
    const csv = buildSalaryRevisionCsv(rows);
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `salary-revision-analytics-${monthsRange}m.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <PayrollHeader currentTab="information" currentSubTitle="Salary Revision Analytics" />
      <div className="mx-4 sm:mx-8 mt-4 space-y-4 pb-16">
        <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <label htmlFor="revision-months-slider" className="text-xs font-semibold text-slate-700">
                Revision not done between 1 to {monthsRange} months
              </label>
              <input
                id="revision-months-slider"
                type="range"
                min={1}
                max={12}
                value={monthsRange}
                onChange={(e) => {
                  setMonthsRange(Number(e.target.value));
                  setPage(1);
                }}
                className="block w-64"
              />
            </div>
            <div className="flex items-center gap-6 text-xs">
              <div>
                <div className="text-slate-400">Longest Revision</div>
                <div className="text-sm font-semibold text-slate-800">{longestRevision} months</div>
              </div>
              <div>
                <div className="text-slate-400">Median Revision</div>
                <div className="text-sm font-semibold text-slate-800">{medianRevision} months</div>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-3 py-2">#</th>
                  <th className="px-3 py-2">Employee Number</th>
                  <th className="px-3 py-2">Name</th>
                  <th className="px-3 py-2">Experience</th>
                  <th className="px-3 py-2">Designation</th>
                  <th className="px-3 py-2">Department</th>
                  <th className="px-3 py-2">Revised Salary</th>
                  <th className="px-3 py-2">Prior Salary</th>
                  <th className="px-3 py-2">Difference</th>
                  <th className="px-3 py-2">Percent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pagedRows.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-3 py-8 text-center text-slate-400">
                      Total Items: 0
                    </td>
                  </tr>
                ) : (
                  pagedRows.map((r) => (
                    <tr key={r.empNo}>
                      <td className="px-3 py-2">{r.index}</td>
                      <td className="px-3 py-2">{r.empNo}</td>
                      <td className="px-3 py-2 font-medium text-slate-800">{r.name}</td>
                      <td className="px-3 py-2">{r.experience}</td>
                      <td className="px-3 py-2">{r.designation}</td>
                      <td className="px-3 py-2">{r.department}</td>
                      <td className="px-3 py-2">₹{r.revisedSalary.toLocaleString("en-IN")}</td>
                      <td className="px-3 py-2">₹{r.priorSalary.toLocaleString("en-IN")}</td>
                      <td className="px-3 py-2">₹{r.difference.toLocaleString("en-IN")}</td>
                      <td className="px-3 py-2">{r.percent.toFixed(1)}%</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded border border-slate-300 px-2.5 py-1 disabled:opacity-40"
              >
                Previous Page
              </button>
              <span className="text-slate-600">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded border border-slate-300 px-2.5 py-1 disabled:opacity-40"
              >
                Next Page
              </button>
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              Export Excel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
