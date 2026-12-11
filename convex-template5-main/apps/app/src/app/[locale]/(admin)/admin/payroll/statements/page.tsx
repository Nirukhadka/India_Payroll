"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import ExcelJS from "exceljs";
import { Download, FileSpreadsheet, Plus, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { PayrollHeader } from "../payroll-header";

interface StatementDef {
  id: string;
  name: string;
  description: string;
  isPublic: boolean;
}

const DEFAULT_STATEMENTS: StatementDef[] = [
  {
    id: "ctc-report",
    name: "CTC Report",
    description: "Employee-wise monthly and annual CTC breakdown",
    isPublic: true,
  },
  {
    id: "salary-register",
    name: "Salary Register",
    description:
      "Complete earnings, statutory deductions, and net pay register",
    isPublic: true,
  },
];

export default function PayrollStatementsPage() {
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;
  const [periodMonth, setPeriodMonth] = useState("2026-11");
  const [statements, setStatements] =
    useState<StatementDef[]>(DEFAULT_STATEMENTS);
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");

  const runs = useQuery(
    api.payroll.listRuns,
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

  const handleDownload = async (stmt: StatementDef) => {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet(stmt.name.slice(0, 31));
    ws.addRow([
      "Employee Name",
      "Period",
      "Gross Earnings",
      "Total Deductions",
      "Net Pay",
    ]);
    const items = (runDetails as any)?.items ?? [];
    for (const item of items) {
      ws.addRow([
        item.employeeName ?? "",
        periodMonth,
        item.grossEarnings ?? 0,
        item.totalDeductions ?? 0,
        item.netPay ?? 0,
      ]);
    }
    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${stmt.name.replace(/\s+/g, "_")}_${periodMonth}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Downloaded ${stmt.name} for ${periodMonth}`);
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <PayrollHeader currentTab="verify" currentSubTitle="Payroll Statement" />
      <div className="mx-4 sm:mx-8 mt-4 space-y-4 pb-12">
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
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
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#3557CA] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8]"
          >
            <Plus className="h-3.5 w-3.5" /> Add Statement
          </button>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
          <div>
            <div className="text-slate-500">Employees in Run</div>
            <div className="text-base font-semibold text-slate-900 mt-0.5">
              {((runDetails as any)?.items ?? []).length}
            </div>
          </div>
          <div>
            <div className="text-slate-500">Organization Gross</div>
            <div className="text-base font-semibold text-slate-900 mt-0.5">
              ₹
              {((runDetails as any)?.items ?? [])
                .reduce((s: number, r: any) => s + (r.grossEarnings ?? 0), 0)
                .toLocaleString("en-IN")}
            </div>
          </div>
          <div>
            <div className="text-slate-500">Organization Deductions</div>
            <div className="text-base font-semibold text-red-600 mt-0.5">
              ₹
              {((runDetails as any)?.items ?? [])
                .reduce((s: number, r: any) => s + (r.totalDeductions ?? 0), 0)
                .toLocaleString("en-IN")}
            </div>
          </div>
          <div>
            <div className="text-slate-500">Organization Net Pay</div>
            <div className="text-base font-semibold text-emerald-700 mt-0.5">
              ₹
              {((runDetails as any)?.items ?? [])
                .reduce((s: number, r: any) => s + (r.netPay ?? 0), 0)
                .toLocaleString("en-IN")}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {statements.map((stmt) => (
            <div
              key={stmt.id}
              className="rounded-lg border border-[#E2E8F0] bg-white p-5 flex items-start justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <div className="rounded-md bg-blue-50 p-2.5 text-[#3557CA]">
                  <FileSpreadsheet className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">
                      {stmt.name}
                    </h3>
                    {stmt.isPublic && (
                      <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                        Public
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">{stmt.description}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleDownload(stmt)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#3557CA] hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" /> Download
              </button>
            </div>
          ))}
        </div>
      </div>

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Add Payroll Statement
              </h3>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newName.trim()) return;
                setStatements([
                  ...statements,
                  {
                    id: `custom-${Date.now()}`,
                    name: newName.trim(),
                    description: newDesc.trim() || "Custom payroll statement",
                    isPublic: true,
                  },
                ]);
                setNewName("");
                setNewDesc("");
                setShowAdd(false);
              }}
              className="p-5 space-y-3.5"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Statement Name *
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Description
                </label>
                <textarea
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  rows={2}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8]"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
