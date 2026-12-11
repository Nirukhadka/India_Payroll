"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { CheckCircle2, Loader2, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { PayrollHeader } from "../payroll-header";

export default function ArrearsPage() {
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;
  const [periodMonth, setPeriodMonth] = useState("2026-11");

  const employees = useQuery(
    api.employees.list,
    workspaceId ? { workspaceId } : "skip",
  );
  const rows = useQuery(
    api.payrollInputsBatch2.listArrears,
    workspaceId ? { workspaceId, periodMonth } : "skip",
  );
  const addArrear = useMutation(api.payrollInputsBatch2.addArrear);
  const processArrear = useMutation(api.payrollInputsBatch2.processArrear);
  const deleteArrear = useMutation(api.payrollInputsBatch2.deleteArrear);

  const [showAdd, setShowAdd] = useState(false);
  const [employeeId, setEmployeeId] = useState("");
  const [effectiveFrom, setEffectiveFrom] = useState("2026-10-01");
  const [amount, setAmount] = useState("");
  const [remarks, setRemarks] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspaceId) return;
    setError(null);
    const targetEmp = (employeeId || employees?.[0]?._id) as
      | Id<"employees">
      | undefined;
    const amt = Number.parseFloat(amount) || 0;
    if (!targetEmp || amt <= 0) {
      setError("Employee and positive Arrear Amount are required.");
      return;
    }
    setSaving(true);
    try {
      await addArrear({
        workspaceId,
        employeeId: targetEmp,
        periodMonth,
        effectiveFrom,
        amount: amt,
        remarks: remarks.trim() || undefined,
      });
      toast.success("Arrear entry added.");
      setShowAdd(false);
      setAmount("");
      setRemarks("");
    } catch (err: any) {
      setError(err?.message ?? "Failed to add arrear.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <PayrollHeader currentTab="inputs" currentSubTitle="Arrears" />
      <div className="mx-4 sm:mx-8 mt-4 space-y-4 pb-12">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-white p-4">
          <div className="flex items-center gap-3">
            <label className="text-xs font-semibold text-slate-600">
              Filter Payroll:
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
            onClick={() => {
              setError(null);
              setShowAdd(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#3557CA] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8]"
          >
            <Plus className="h-3.5 w-3.5" /> Pay Arrears
          </button>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Employee Name</th>
                <th className="px-4 py-2.5 font-semibold">Payroll</th>
                <th className="px-4 py-2.5 font-semibold">Effective From</th>
                <th className="px-4 py-2.5 font-semibold">Amount</th>
                <th className="px-4 py-2.5 font-semibold">Status</th>
                <th className="px-4 py-2.5 font-semibold text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows === undefined ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center">
                    <Loader2 className="h-5 w-5 animate-spin text-blue-600 mx-auto" />
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">
                    Nothing to show! Employee arrears will appear here.
                  </td>
                </tr>
              ) : (
                rows.map((r: any) => (
                  <tr key={r._id} className="hover:bg-slate-50/50">
                    <td className="px-4 py-2.5 font-medium text-slate-800">
                      {r.employeeName}
                    </td>
                    <td className="px-4 py-2.5">{r.periodMonth}</td>
                    <td className="px-4 py-2.5">{r.effectiveFrom}</td>
                    <td className="px-4 py-2.5 font-semibold">
                      ₹{r.amount.toLocaleString("en-IN")}
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`rounded px-2 py-0.5 text-[11px] font-semibold uppercase ${
                          r.status === "processed"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right space-x-2">
                      {r.status === "pending" && (
                        <button
                          type="button"
                          onClick={() =>
                            workspaceId &&
                            processArrear({ workspaceId, id: r._id })
                          }
                          className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="h-3 w-3" /> Process
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          workspaceId &&
                          deleteArrear({ workspaceId, id: r._id })
                        }
                        className="text-slate-400 hover:text-red-600 p-1"
                        title="Delete"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Pay Arrears
              </h3>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAdd} className="p-5 space-y-3.5">
              {error && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {error}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Employee *
                </label>
                <select
                  value={employeeId || employees?.[0]?._id || ""}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs bg-white"
                >
                  {(employees ?? []).map((emp: any) => (
                    <option key={emp._id} value={emp._id}>
                      {emp.firstName} {emp.lastName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Arrear Effective From *
                </label>
                <input
                  type="date"
                  value={effectiveFrom}
                  onChange={(e) => setEffectiveFrom(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Amount (INR) *
                </label>
                <input
                  type="number"
                  min="1"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Remarks
                </label>
                <textarea
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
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
                  disabled={saving}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
