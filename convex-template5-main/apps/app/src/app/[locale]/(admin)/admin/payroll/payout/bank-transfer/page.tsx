"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import ExcelJS from "exceljs";
import { CheckCircle2, Download, Loader2, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { PayrollHeader } from "../../payroll-header";

export default function BankTransferPage() {
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;
  const [periodMonth, setPeriodMonth] = useState("2026-11");

  const batches = useQuery(
    api.payrollPayouts.listPayoutBatches,
    workspaceId
      ? { workspaceId, periodMonth, batchType: "bank_transfer" }
      : "skip",
  );
  const createBatch = useMutation(api.payrollPayouts.createPayoutBatch);
  const updateStatus = useMutation(api.payrollPayouts.updatePayoutBatchStatus);
  const [creating, setCreating] = useState(false);

  const handleCreate = async () => {
    if (!workspaceId) return;
    setCreating(true);
    try {
      const res = await createBatch({
        workspaceId,
        periodMonth,
        batchType: "bank_transfer",
      });
      toast.success(`Created Bank Transfer batch ${res.batchNumber}`);
    } catch (err: any) {
      toast.error(err?.message ?? "Failed to create bank transfer batch");
    } finally {
      setCreating(false);
    }
  };

  const handleExportBatch = async (batch: any) => {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Bank Transfer");
    ws.addRow(["Batch Number", "Period", "Employees", "Total Amount", "Status"]);
    ws.addRow([
      batch.batchNumber,
      batch.periodMonth,
      batch.employeeCount,
      batch.totalAmount,
      batch.status,
    ]);
    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${batch.batchNumber}_Bank_Advice.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <PayrollHeader currentTab="payout" currentSubTitle="Bank Transfer" />
      <div className="mx-4 sm:mx-8 mt-4 space-y-4 pb-12">
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <label className="text-xs font-semibold text-slate-600">
              Regular Payroll:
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
            disabled={creating}
            onClick={handleCreate}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            {creating ? "Creating..." : "Create Bank Transfer"}
          </button>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Batch Number</th>
                <th className="px-4 py-2.5 font-semibold">Period</th>
                <th className="px-4 py-2.5 font-semibold text-right">
                  Employees
                </th>
                <th className="px-4 py-2.5 font-semibold text-right">
                  Total Net Pay
                </th>
                <th className="px-4 py-2.5 font-semibold">Status</th>
                <th className="px-4 py-2.5 font-semibold text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {batches === undefined ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center">
                    <Loader2 className="h-5 w-5 animate-spin text-blue-600 mx-auto" />
                  </td>
                </tr>
              ) : batches.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">
                    No bank transfer created for this Payroll. Create a bank
                    transfer to view batches here.
                  </td>
                </tr>
              ) : (
                batches.map((b: any) => (
                  <tr key={b._id} className="hover:bg-slate-50/50">
                    <td className="px-4 py-2.5 font-semibold">
                      {b.batchNumber}
                    </td>
                    <td className="px-4 py-2.5">{b.periodMonth}</td>
                    <td className="px-4 py-2.5 text-right">
                      {b.employeeCount}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      ₹{b.totalAmount.toLocaleString("en-IN")}
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                          b.status === "PAID"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-blue-50 text-[#3557CA]"
                        }`}
                      >
                        {b.status}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => handleExportBatch(b)}
                        className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Download className="h-3 w-3" /> Bank Advice
                      </button>
                      {b.status === "GENERATED" && (
                        <button
                          type="button"
                          onClick={() =>
                            workspaceId &&
                            updateStatus({
                              workspaceId,
                              id: b._id,
                              status: "APPROVED",
                            })
                          }
                          className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="h-3 w-3" /> Approve
                        </button>
                      )}
                    </td>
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
