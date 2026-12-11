"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import ExcelJS from "exceljs";
import { Download, Loader2, Search } from "lucide-react";
import { useState } from "react";
import { PayrollHeader } from "../payroll-header";

export default function QuickSalaryStatementPage() {
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;
  const [periodMonth, setPeriodMonth] = useState("2026-11");
  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");

  const runs = useQuery(
    api.payroll.listRuns,
    workspaceId ? { workspaceId } : "skip",
  );
  const employees = useQuery(
    api.employees.list,
    workspaceId ? { workspaceId } : "skip",
  );

  const activeRun = (runs ?? []).find(
    (r: any) => r.periodMonth === periodMonth,
  );
  const runDetails = useQuery(
    api.payroll.getRunDetails,
    workspaceId && activeRun?._id
      ? { workspaceId, payrollRunId: activeRun._id }
      : "skip",
  );

  const rows = ((runDetails as any)?.items ?? []).filter((item: any) => {
    if (statusFilter !== "All" && item.status !== statusFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      (item.employeeName ?? "").toLowerCase().includes(q) ||
      (item.employeeCode ?? "").toLowerCase().includes(q)
    );
  });

  const handleExportExcel = async () => {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Quick Salary Statement");
    ws.addRow([
      "Employee No",
      "Name",
      "Days In Month",
      "Effective Workdays",
      "Basic",
      "HRA",
      "Special Allowance",
      "Gross",
      "PF",
      "ESI",
      "Prof Tax",
      "Total Deductions",
      "Net Pay",
    ]);
    for (const r of rows) {
      ws.addRow([
        r.employeeCode ?? "",
        r.employeeName ?? "",
        r.workingDays ?? 30,
        r.payableDays ?? 30,
        r.basicSalary ?? 0,
        r.hra ?? 0,
        r.specialAllowance ?? 0,
        r.grossEarnings ?? 0,
        r.pfEmployee ?? 0,
        r.esiEmployee ?? 0,
        r.professionalTax ?? 0,
        r.totalDeductions ?? 0,
        r.netPay ?? 0,
      ]);
    }
    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Quick_Salary_Statement_${periodMonth}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <PayrollHeader
        currentTab="verify"
        currentSubTitle="Quick Salary Statement"
      />
      <div className="mx-4 sm:mx-8 mt-4 space-y-4 pb-12">
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-slate-600">
                Payroll Month:
              </label>
              <input
                type="month"
                value={periodMonth}
                onChange={(e) => setPeriodMonth(e.target.value)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-slate-600">
                Employee Filter:
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs bg-white"
              >
                <option value="All">All</option>
                <option value="active">Current Employees</option>
                <option value="inactive">Past Employees</option>
              </select>
            </div>
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search employee..."
                className="rounded-lg border border-slate-200 pl-8 pr-3 py-1.5 text-xs"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#3557CA] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8]"
          >
            <Download className="h-3.5 w-3.5" /> Export to Excel
          </button>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-3 py-2.5 font-semibold">#</th>
                <th className="px-3 py-2.5 font-semibold">Employee No</th>
                <th className="px-3 py-2.5 font-semibold">Name</th>
                <th className="px-3 py-2.5 font-semibold">Days</th>
                <th className="px-3 py-2.5 font-semibold">Workdays</th>
                <th className="px-3 py-2.5 font-semibold text-right">Basic</th>
                <th className="px-3 py-2.5 font-semibold text-right">HRA</th>
                <th className="px-3 py-2.5 font-semibold text-right">Gross</th>
                <th className="px-3 py-2.5 font-semibold text-right">PF</th>
                <th className="px-3 py-2.5 font-semibold text-right">ESI</th>
                <th className="px-3 py-2.5 font-semibold text-right">
                  Prof Tax
                </th>
                <th className="px-3 py-2.5 font-semibold text-right">
                  Deductions
                </th>
                <th className="px-3 py-2.5 font-semibold text-right">
                  Net Pay
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {runs === undefined || employees === undefined ? (
                <tr>
                  <td colSpan={13} className="p-8 text-center">
                    <Loader2 className="h-5 w-5 animate-spin text-blue-600 mx-auto" />
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={13} className="p-8 text-center text-slate-400">
                    No processed payroll records found for {periodMonth}.
                  </td>
                </tr>
              ) : (
                rows.map((r: any, idx: number) => (
                  <tr key={r._id ?? idx} className="hover:bg-slate-50/50">
                    <td className="px-3 py-2.5">{idx + 1}</td>
                    <td className="px-3 py-2.5">{r.employeeCode || "—"}</td>
                    <td className="px-3 py-2.5 font-medium text-slate-800">
                      {r.employeeName}
                    </td>
                    <td className="px-3 py-2.5">{r.workingDays ?? 30}</td>
                    <td className="px-3 py-2.5">{r.payableDays ?? 30}</td>
                    <td className="px-3 py-2.5 text-right">
                      ₹{(r.basicSalary ?? 0).toLocaleString("en-IN")}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      ₹{(r.hra ?? 0).toLocaleString("en-IN")}
                    </td>
                    <td className="px-3 py-2.5 text-right font-medium">
                      ₹{(r.grossEarnings ?? 0).toLocaleString("en-IN")}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      ₹{(r.pfEmployee ?? 0).toLocaleString("en-IN")}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      ₹{(r.esiEmployee ?? 0).toLocaleString("en-IN")}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      ₹{(r.professionalTax ?? 0).toLocaleString("en-IN")}
                    </td>
                    <td className="px-3 py-2.5 text-right text-red-600">
                      ₹{(r.totalDeductions ?? 0).toLocaleString("en-IN")}
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold text-emerald-700">
                      ₹{(r.netPay ?? 0).toLocaleString("en-IN")}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {rows.length > 0 && (
              <tfoot className="bg-slate-50 border-t-2 border-slate-200 font-semibold text-slate-800">
                <tr>
                  <td colSpan={5} className="px-3 py-2.5">
                    Organization Totals ({rows.length} employees)
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    ₹
                    {rows
                      .reduce((s: number, r: any) => s + (r.basicSalary ?? 0), 0)
                      .toLocaleString("en-IN")}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    ₹
                    {rows
                      .reduce((s: number, r: any) => s + (r.hra ?? 0), 0)
                      .toLocaleString("en-IN")}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    ₹
                    {rows
                      .reduce(
                        (s: number, r: any) => s + (r.grossEarnings ?? 0),
                        0,
                      )
                      .toLocaleString("en-IN")}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    ₹
                    {rows
                      .reduce((s: number, r: any) => s + (r.pfEmployee ?? 0), 0)
                      .toLocaleString("en-IN")}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    ₹
                    {rows
                      .reduce((s: number, r: any) => s + (r.esiEmployee ?? 0), 0)
                      .toLocaleString("en-IN")}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    ₹
                    {rows
                      .reduce(
                        (s: number, r: any) => s + (r.professionalTax ?? 0),
                        0,
                      )
                      .toLocaleString("en-IN")}
                  </td>
                  <td className="px-3 py-2.5 text-right text-red-600">
                    ₹
                    {rows
                      .reduce(
                        (s: number, r: any) => s + (r.totalDeductions ?? 0),
                        0,
                      )
                      .toLocaleString("en-IN")}
                  </td>
                  <td className="px-3 py-2.5 text-right text-emerald-700">
                    ₹
                    {rows
                      .reduce((s: number, r: any) => s + (r.netPay ?? 0), 0)
                      .toLocaleString("en-IN")}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
          <div className="border-t border-slate-100 bg-slate-50 px-4 py-2 text-xs text-slate-500">
            Total Items: {rows.length}
          </div>
        </div>
      </div>
    </div>
  );
}
