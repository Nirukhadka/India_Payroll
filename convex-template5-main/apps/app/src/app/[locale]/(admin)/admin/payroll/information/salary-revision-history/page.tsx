"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { ArrowDown, ArrowUp, Download, Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { PayrollHeader } from "../../payroll-header";
import { buildSalaryRevisionWorkbook } from "./export-xlsx";

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatDateDisplay(ts: number): string {
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return String(ts);
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function formatPayoutMonth(ts: number): string {
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", { month: "short", year: "numeric" }).toUpperCase();
}

function monthsBetween(a: number, b: number): number {
  const d1 = new Date(a);
  const d2 = new Date(b);
  if (Number.isNaN(d1.getTime()) || Number.isNaN(d2.getTime())) return 0;
  return Math.max(0, (d2.getFullYear() - d1.getFullYear()) * 12 + (d2.getMonth() - d1.getMonth()));
}

export default function SalaryRevisionHistoryPage() {
  const router = useRouter();
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;

  const employees = useQuery(
    api.employees.list,
    workspaceId ? { workspaceId } : "skip",
  );

  const [showHelp, setShowHelp] = useState(true);
  const [employeeType, setEmployeeType] = useState<"current" | "all" | "resigned">("current");
  const [search, setSearch] = useState("");
  const [selectedEmpId, setSelectedEmpId] = useState<string | null>(null);

  const revisions = useQuery(
    api.salaries.listByEmployee,
    workspaceId && selectedEmpId
      ? { workspaceId, employeeId: selectedEmpId as Id<"employees"> }
      : "skip",
  );

  const filteredEmployees = useMemo(() => {
    const list = employees ?? [];
    if (!search.trim()) return [];
    const q = search.toLowerCase();
    return list
      .filter((e) => {
        if (employeeType === "current" && e.status !== "active") return false;
        if (employeeType === "resigned" && e.status === "active") return false;
        const name = `${e.firstName} ${e.lastName}`.toLowerCase();
        const code = (e.employeeIdNumber ?? "").toLowerCase();
        return name.includes(q) || code.includes(q);
      })
      .slice(0, 10);
  }, [employees, employeeType, search]);

  const selectedEmp = (employees ?? []).find((e) => e._id === selectedEmpId) ?? null;

  const sortedDesc = useMemo(() => {
    return [...(revisions ?? [])].sort((a, b) => b.effectiveDate - a.effectiveDate);
  }, [revisions]);

  const sortedAsc = useMemo(() => [...sortedDesc].reverse(), [sortedDesc]);

  const metrics = useMemo(() => {
    if (!sortedDesc.length) return { last: "0 Month", median: "0 Month", max: "0 Month" };
    const latest = sortedDesc[0]!;
    const lastMonths = monthsBetween(latest.effectiveDate, Date.now());
    if (sortedAsc.length < 2) {
      return { last: `${lastMonths} Month`, median: "0 Month", max: "0 Month" };
    }
    const gaps: number[] = [];
    for (let i = 1; i < sortedAsc.length; i++) {
      gaps.push(monthsBetween(sortedAsc[i - 1]!.effectiveDate, sortedAsc[i]!.effectiveDate));
    }
    gaps.sort((a, b) => a - b);
    const mid = Math.floor(gaps.length / 2);
    const median = gaps.length % 2 === 0 ? Math.round((gaps[mid - 1]! + gaps[mid]!) / 2) : gaps[mid]!;
    const max = gaps[gaps.length - 1]!;
    return { last: `${lastMonths} Month`, median: `${median} Month`, max: `${max} Month` };
  }, [sortedDesc, sortedAsc]);

  const handleExportXlsx = async () => {
    if (!selectedEmp || !sortedDesc.length) {
      toast.error("Select an employee with revision history to export.");
      return;
    }
    try {
      const buf = await buildSalaryRevisionWorkbook(selectedEmp, sortedDesc);
      const blob = new Blob([buf as BlobPart], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const safeEmpNo = (selectedEmp.employeeIdNumber || selectedEmp._id).replace(/[^a-zA-Z0-9_-]/g, "_");
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `salary-revision-history-${safeEmpNo}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Failed to export Excel workbook.");
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <PayrollHeader currentTab="information" currentSubTitle="Salary Revision History" />

      <div className="mx-4 sm:mx-8 mt-4 space-y-4 pb-16">
        {showHelp ? (
          <div className="rounded-md border border-[#cfe2f3] bg-[#f4f9fd] px-4 py-3 text-xs text-slate-700">
            <div className="flex items-start justify-between gap-4">
              <p className="leading-relaxed">
                The <span className="font-semibold">Salary Revision History</span> page allows you to filter your employees and view their salary revision history. Click{" "}
                <span className="font-semibold">Revise Salary</span> to revise the salary of your employees. You can also compare the salary of an employee against their peers. To compare, specify who the peers of an employee are, by clicking{" "}
                <span className="font-semibold">Define Peers</span>. Click{" "}
                <span className="font-semibold">Export Excel</span> to download the data in an Excel file.
              </p>
              <button
                type="button"
                onClick={() => setShowHelp(false)}
                className="shrink-0 text-blue-600 hover:underline"
              >
                Hide Help
              </button>
            </div>
            <p className="mt-2 text-slate-600">
              Explore the Salary Revision History page with{" "}
              <Link href="/admin/payroll/information" className="text-blue-600 hover:underline">
                Help-Doc
              </Link>{" "}
              and{" "}
              <Link href="/admin/payroll/information" className="text-blue-600 hover:underline">
                FAQs
              </Link>
              .
            </p>
          </div>
        ) : (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowHelp(true)}
              className="text-xs text-blue-600 hover:underline"
            >
              Show Help
            </button>
          </div>
        )}

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-bold text-slate-900">
            Start searching to see specific employee details here
          </h2>
          <div className="mt-4 flex flex-wrap items-center gap-4 text-xs">
            <div className="flex items-center gap-2">
              <label htmlFor="emp-type-select" className="text-slate-500 font-medium">
                Employee Type:
              </label>
              <select
                id="emp-type-select"
                value={employeeType}
                onChange={(e) => {
                  setEmployeeType(e.target.value as "current" | "all" | "resigned");
                  setSelectedEmpId(null);
                  setSearch("");
                }}
                className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-slate-800"
              >
                <option value="current">Current Employees</option>
                <option value="all">All Employees</option>
                <option value="resigned">Former Employees</option>
              </select>
            </div>

            {selectedEmp ? (
              <div className="flex items-center gap-3 rounded-full border border-slate-300 bg-white px-3 py-1.5">
                <div>
                  <div className="font-semibold text-slate-900">
                    {selectedEmp.firstName} {selectedEmp.lastName}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    #{selectedEmp.employeeIdNumber || "—"}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Clear selected employee"
                  onClick={() => {
                    setSelectedEmpId(null);
                    setSearch("");
                  }}
                  className="text-slate-400 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="relative flex-1 min-w-[240px] max-w-sm">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  aria-label="Search Employee"
                  placeholder="Search by Emp No / Name"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden"
                />
                {search.trim() && (
                  <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-60 overflow-auto rounded border border-slate-200 bg-white shadow-lg">
                    {employees === undefined ? (
                      <div className="px-3 py-2 text-xs text-slate-400">Searching...</div>
                    ) : filteredEmployees.length === 0 ? (
                      <div className="px-3 py-2 text-xs text-slate-500">No matching employee found.</div>
                    ) : (
                      filteredEmployees.map((emp) => (
                        <button
                          key={emp._id}
                          type="button"
                          onClick={() => {
                            setSelectedEmpId(emp._id);
                            setSearch("");
                          }}
                          className="flex w-full items-center justify-between px-3 py-2 text-left text-xs hover:bg-slate-50"
                        >
                          <span className="font-medium text-slate-800">
                            {emp.firstName} {emp.lastName}
                          </span>
                          <span className="font-mono text-[11px] text-slate-500">
                            #{emp.employeeIdNumber || "—"}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {selectedEmp && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-4">
              <div className="grid grid-cols-3 divide-x divide-slate-200 rounded-lg border border-slate-200 bg-white text-center">
                <div className="p-3">
                  <div className="text-xs font-semibold text-slate-700">Last Revision</div>
                  <div className="mt-1 text-xs text-slate-600">{metrics.last}</div>
                </div>
                <div className="p-3">
                  <div className="text-xs font-semibold text-slate-700">Median Revision Period</div>
                  <div className="mt-1 text-xs text-slate-600">{metrics.median}</div>
                </div>
                <div className="p-3">
                  <div className="text-xs font-semibold text-slate-700">Max Revision Period</div>
                  <div className="mt-1 text-xs text-slate-600">{metrics.max}</div>
                </div>
              </div>

              <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-slate-700">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Effective Date</th>
                      <th className="px-4 py-2.5 font-semibold">Payout Month</th>
                      <th className="px-4 py-2.5 font-semibold">MONTHLY CTC</th>
                      <th className="px-4 py-2.5 font-semibold">Designation</th>
                      <th className="px-4 py-2.5 font-semibold">Department</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {revisions === undefined ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                          Loading revision history...
                        </td>
                      </tr>
                    ) : sortedDesc.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                          No salary revision history found for this employee.
                        </td>
                      </tr>
                    ) : (
                      sortedDesc.map((rev, idx) => {
                        const prev = sortedDesc[idx + 1];
                        const diff = prev ? rev.grossSalary - prev.grossSalary : 0;
                        const pct = prev && prev.grossSalary > 0 ? (diff / prev.grossSalary) * 100 : 0;
                        return (
                          <tr key={rev._id} className="hover:bg-slate-50/60">
                            <td className="px-4 py-3 font-semibold text-slate-800">
                              {formatDateDisplay(rev.effectiveDate)}
                            </td>
                            <td className="px-4 py-3 font-medium text-slate-700">
                              {formatPayoutMonth(rev.effectiveDate)}
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-semibold text-slate-900">
                                {formatInr(rev.grossSalary)}
                              </div>
                              <div
                                className={`mt-0.5 flex items-center gap-1 text-[11px] ${
                                  diff > 0
                                    ? "text-emerald-600"
                                    : diff < 0
                                      ? "text-rose-600"
                                      : "text-slate-500"
                                }`}
                              >
                                {diff > 0 && <ArrowUp className="h-3 w-3" />}
                                {diff < 0 && <ArrowDown className="h-3 w-3" />}
                                <span>
                                  {diff > 0 ? "+" : ""}
                                  {pct.toFixed(2)}% ({formatInr(Math.abs(diff))})
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-slate-700">
                              {selectedEmp.designation || "—"}
                            </td>
                            <td className="px-4 py-3 text-slate-700">
                              {selectedEmp.department || "—"}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    router.push(`/admin/payroll/inputs/salary-revision?employeeId=${selectedEmp._id}`)
                  }
                  className="rounded bg-[#2d5be3] px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
                >
                  Revise Salary
                </button>
                <button
                  type="button"
                  onClick={() => void handleExportXlsx()}
                  className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export Excel
                </button>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="mb-2 text-xs font-semibold text-slate-700">
                  Monthly CTC Trend
                </div>
                {sortedAsc.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-400">
                    No chart data available.
                  </div>
                ) : (
                  <svg viewBox="0 0 320 160" className="h-40 w-full">
                    {(() => {
                      const maxVal = Math.max(...sortedAsc.map((r) => r.grossSalary), 1);
                      const pts = sortedAsc.map((r, i) => {
                        const x =
                          sortedAsc.length === 1
                            ? 160
                            : 30 + (i / (sortedAsc.length - 1)) * 260;
                        const y = 130 - (r.grossSalary / maxVal) * 100;
                        return { x, y, r };
                      });
                      const poly = pts.map((p) => `${p.x},${p.y}`).join(" ");
                      return (
                        <>
                          <line x1="25" y1="130" x2="295" y2="130" stroke="#e2e8f0" />
                          {pts.length > 1 && (
                            <polyline
                              fill="none"
                              stroke="#2563eb"
                              strokeWidth="2"
                              points={poly}
                            />
                          )}
                          {pts.map((p) => (
                            <g key={p.r._id}>
                              <circle cx={p.x} cy={p.y} r="4" fill="#2563eb">
                                <title>
                                  {formatDateDisplay(p.r.effectiveDate)}: {formatInr(p.r.grossSalary)}
                                </title>
                              </circle>
                              <text
                                x={p.x}
                                y="148"
                                textAnchor="middle"
                                fontSize="9"
                                fill="#64748b"
                              >
                                {formatDateDisplay(p.r.effectiveDate)}
                              </text>
                            </g>
                          ))}
                        </>
                      );
                    })()}
                  </svg>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
