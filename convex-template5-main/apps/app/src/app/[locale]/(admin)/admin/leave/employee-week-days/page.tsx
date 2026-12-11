"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { Loader2, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { WorkforceHeader } from "../workforce-header";

const DAY_OPTIONS = ["Working Day", "Weekly Off", "Half Day"];

export default function EmployeeWeekDaysPage() {
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;

  const employees = useQuery(
    api.employees.list,
    workspaceId ? { workspaceId } : "skip",
  );
  const rows = useQuery(
    api.workforceAdmin.listEmployeeWeekDays,
    workspaceId ? { workspaceId } : "skip",
  );
  const savePattern = useMutation(api.workforceAdmin.saveEmployeeWeekDays);
  const deletePattern = useMutation(api.workforceAdmin.deleteEmployeeWeekDays);

  const [showAdd, setShowAdd] = useState(false);
  const [employeeId, setEmployeeId] = useState("");
  const [fromDate, setFromDate] = useState("2026-01-01");
  const [toDate, setToDate] = useState("2026-12-31");
  const [days, setDays] = useState({
    sunday: "Weekly Off",
    monday: "Working Day",
    tuesday: "Working Day",
    wednesday: "Working Day",
    thursday: "Working Day",
    friday: "Working Day",
    saturday: "Weekly Off",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspaceId) return;
    setError(null);
    const targetEmp = (employeeId || employees?.[0]?._id) as
      | Id<"employees">
      | undefined;
    if (!targetEmp) return;
    if (toDate < fromDate) {
      setError("To Date must be on or after From Date.");
      return;
    }
    setSaving(true);
    try {
      await savePattern({
        workspaceId,
        employeeId: targetEmp,
        fromDate,
        toDate,
        ...days,
      });
      toast.success("Employee week days saved.");
      setShowAdd(false);
    } catch (err: any) {
      setError(err?.message ?? "Failed to save week days.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <WorkforceHeader
        currentCategory="admin-tools"
        currentPageTitle="Employee Week Days"
      />
      <div className="mx-4 sm:mx-8 mt-4 space-y-4 pb-12">
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 flex items-center justify-between">
          <div className="text-xs text-slate-600">
            Override working days and weekly offs for specific employees and
            date ranges.
          </div>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setShowAdd(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#3557CA] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8]"
          >
            <Plus className="h-3.5 w-3.5" /> Add
          </button>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-3 py-2.5 font-semibold">Employee</th>
                <th className="px-3 py-2.5 font-semibold">From Date</th>
                <th className="px-3 py-2.5 font-semibold">To Date</th>
                <th className="px-3 py-2.5 font-semibold">Sun</th>
                <th className="px-3 py-2.5 font-semibold">Mon</th>
                <th className="px-3 py-2.5 font-semibold">Tue</th>
                <th className="px-3 py-2.5 font-semibold">Wed</th>
                <th className="px-3 py-2.5 font-semibold">Thu</th>
                <th className="px-3 py-2.5 font-semibold">Fri</th>
                <th className="px-3 py-2.5 font-semibold">Sat</th>
                <th className="px-3 py-2.5 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows === undefined ? (
                <tr>
                  <td colSpan={11} className="p-8 text-center">
                    <Loader2 className="h-5 w-5 animate-spin text-blue-600 mx-auto" />
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={11} className="p-8 text-center text-slate-400">
                    Total Items: 0
                  </td>
                </tr>
              ) : (
                rows.map((r: any) => (
                  <tr key={r._id} className="hover:bg-slate-50/50">
                    <td className="px-3 py-2.5 font-medium text-slate-800">
                      {r.employeeName}
                    </td>
                    <td className="px-3 py-2.5">{r.fromDate}</td>
                    <td className="px-3 py-2.5">{r.toDate}</td>
                    <td className="px-3 py-2.5">{r.sunday}</td>
                    <td className="px-3 py-2.5">{r.monday}</td>
                    <td className="px-3 py-2.5">{r.tuesday}</td>
                    <td className="px-3 py-2.5">{r.wednesday}</td>
                    <td className="px-3 py-2.5">{r.thursday}</td>
                    <td className="px-3 py-2.5">{r.friday}</td>
                    <td className="px-3 py-2.5">{r.saturday}</td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          workspaceId &&
                          deletePattern({ workspaceId, id: r._id })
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
          <div className="w-full max-w-lg rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Add Employee Week Days
              </h3>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-3">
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
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    From Date *
                  </label>
                  <input
                    type="date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    To Date *
                  </label>
                  <input
                    type="date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                    required
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(
                  [
                    "sunday",
                    "monday",
                    "tuesday",
                    "wednesday",
                    "thursday",
                    "friday",
                    "saturday",
                  ] as const
                ).map((d) => (
                  <div key={d}>
                    <label className="block text-[11px] font-semibold text-slate-600 capitalize mb-1">
                      {d}
                    </label>
                    <select
                      value={days[d]}
                      onChange={(e) =>
                        setDays({ ...days, [d]: e.target.value })
                      }
                      className="w-full rounded border border-slate-200 px-2 py-1 text-[11px] bg-white"
                    >
                      {DAY_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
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
