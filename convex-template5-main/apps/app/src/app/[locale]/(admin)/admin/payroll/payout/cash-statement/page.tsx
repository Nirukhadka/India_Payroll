"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import ExcelJS from "exceljs";
import { Download, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { PayrollHeader } from "../../payroll-header";

export default function CashStatementPage() {
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;
  const [periodMonth, setPeriodMonth] = useState("2026-11");
  const [paymentType, setPaymentType] = useState("Cash");

  const summary = useQuery(
    api.payrollLifecycle.getBankPayoutSummary,
    workspaceId ? { workspaceId, periodMonth } : "skip",
  );

  const records = (summary as any)?.records ?? [];

  const handleExport = async (title: string) => {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet(title.slice(0, 31));
    ws.addRow(["Employee No", "Name", "Net Pay", "Payment Mode", "Status"]);
    for (const r of records) {
      ws.addRow([
        r.employeeCode ?? "",
        r.employeeName ?? "",
        r.netSalary ?? 0,
        paymentType,
        r.status ?? "PENDING",
      ]);
    }
    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title.replace(/\s+/g, "_")}_${periodMonth}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${title}`);
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <PayrollHeader
        currentTab="payout"
        currentSubTitle="Cheque / Cash Statement"
      />
      <div className="mx-4 sm:mx-8 mt-4 space-y-4 pb-12">
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="month"
              value={periodMonth}
              onChange={(e) => setPeriodMonth(e.target.value)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
            />
            <select
              value={paymentType}
              onChange={(e) => setPaymentType(e.target.value)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs bg-white"
            >
              <option value="Cash">Payment Type: Cash</option>
              <option value="Cheque">Payment Type: Cheque</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleExport("Cash Paid Report")}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" /> Cash Paid Report
            </button>
            <button
              type="button"
              onClick={() => handleExport("Cash Unpaid Report")}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" /> Cash Unpaid Report
            </button>
          </div>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Employee No</th>
                <th className="px-4 py-2.5 font-semibold">Name</th>
                <th className="px-4 py-2.5 font-semibold text-right">
                  Net Pay
                </th>
                <th className="px-4 py-2.5 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {summary === undefined ? (
                <tr>
                  <td colSpan={4} className="p-8 text-center">
                    <Loader2 className="h-5 w-5 animate-spin text-blue-600 mx-auto" />
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-slate-400">
                    Total Items: 0
                  </td>
                </tr>
              ) : (
                records.map((r: any, idx: number) => (
                  <tr key={idx}>
                    <td className="px-4 py-2.5">{r.employeeCode || "—"}</td>
                    <td className="px-4 py-2.5 font-medium">
                      {r.employeeName}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      ₹{(r.netSalary ?? 0).toLocaleString("en-IN")}
                    </td>
                    <td className="px-4 py-2.5">{r.status ?? "PENDING"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
