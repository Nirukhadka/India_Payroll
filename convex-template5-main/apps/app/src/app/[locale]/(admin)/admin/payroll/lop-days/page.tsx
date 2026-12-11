"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { CalendarOff, Loader2, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { PayrollHeader } from "../payroll-header";

const TABS = [
  { id: "lop", label: "LOP" },
  { id: "reversal", label: "LOP Reversal" },
  { id: "retrospective", label: "Retrospective LOP" },
] as const;

export default function LopDaysPage() {
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;
  const [periodMonth, setPeriodMonth] = useState("2026-11");
  const [activeTab, setActiveTab] =
    useState<(typeof TABS)[number]["id"]>("lop");

  const employees = useQuery(
    api.employees.list,
    workspaceId ? { workspaceId } : "skip",
  );
  const entries = useQuery(
    api.payrollInputsBatch2.listLopEntries,
    workspaceId ? { workspaceId, periodMonth } : "skip",
  );
  const addEntry = useMutation(api.payrollInputsBatch2.addLopEntry);
  const deleteEntry = useMutation(api.payrollInputsBatch2.deleteLopEntry);

  const [showAdd, setShowAdd] = useState(false);
  const [employeeId, setEmployeeId] = useState("");
  const [days, setDays] = useState("1");
  const [remarks, setRemarks] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filtered = (entries ?? []).filter((e: any) => e.lopType === activeTab);
  const parsedDays = Number.parseFloat(days) || 0;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspaceId) return;
    setError(null);
    const targetEmp = (employeeId || employees?.[0]?._id) as
      | Id<"employees">
      | undefined;
    if (!targetEmp) {
      setError("Please select an employee.");
      return;
    }
    if (parsedDays <= 0 || parsedDays > 31) {
      setError("LOP days must be between 0.5 and 31.");
      return;
    }
    setSaving(true);
    try {
      await addEntry({
        workspaceId,
        employeeId: targetEmp,
        periodMonth,
        lopType: activeTab,
        days: parsedDays,
        remarks: remarks.trim() || undefined,
      });
      toast.success("LOP entry saved.");
      setShowAdd(false);
      setDays("1");
      setRemarks("");
    } catch (err: any) {
      setError(err?.message ?? "Failed to save LOP entry.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <PayrollHeader currentTab="inputs" currentSubTitle="Employee LOP Days" />
      <div className="mx-4 sm:mx-8 mt-4 space-y-4 pb-12">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-white p-4">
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
            onClick={() => {
              setError(null);
              setShowAdd(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#3557CA] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8]"
          >
            <Plus className="h-3.5 w-3.5" /> Add LOP Days
          </button>
        </div>

        <div className="border-b border-slate-200 flex gap-6 px-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`pb-2.5 text-xs font-semibold border-b-2 transition ${
                activeTab === t.id
                  ? "border-[#3557CA] text-[#3557CA]"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Employee</th>
                <th className="px-4 py-2.5 font-semibold">Period</th>
                <th className="px-4 py-2.5 font-semibold">Days</th>
                <th className="px-4 py-2.5 font-semibold">Remarks</th>
                <th className="px-4 py-2.5 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {entries === undefined ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center">
                    <Loader2 className="h-5 w-5 animate-spin text-blue-600 mx-auto" />
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-400">
                    <CalendarOff className="h-6 w-6 mx-auto mb-1 text-slate-300" />
                    No {TABS.find((t) => t.id === activeTab)?.label} records
                    found.
                  </td>
                </tr>
              ) : (
                filtered.map((row: any) => (
                  <tr key={row._id} className="hover:bg-slate-50/50">
                    <td className="px-4 py-2.5 font-medium text-slate-800">
                      {row.employeeName}{" "}
                      <span className="text-slate-400">
                        ({row.employeeCode})
                      </span>
                    </td>
                    <td className="px-4 py-2.5">{row.periodMonth}</td>
                    <td className="px-4 py-2.5 font-semibold">{row.days}</td>
                    <td className="px-4 py-2.5 text-slate-500">
                      {row.remarks || "—"}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          workspaceId &&
                          deleteEntry({ workspaceId, id: row._id })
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
                Add {TABS.find((t) => t.id === activeTab)?.label}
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
                  Number of Days *
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="31"
                  value={days}
                  onChange={(e) => setDays(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="rounded-md bg-slate-50 border border-slate-200 p-3 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Workdays</span>
                  <span className="font-semibold">30</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">LOP Days</span>
                  <span className="font-semibold">{parsedDays}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Payment Days</span>
                  <span className="font-semibold">
                    {Math.max(0, 30 - parsedDays)}
                  </span>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Remarks
                </label>
                <textarea
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  rows={2}
                  maxLength={250}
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
