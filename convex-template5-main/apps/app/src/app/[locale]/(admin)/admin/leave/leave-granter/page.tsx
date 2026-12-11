"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { Loader2, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { WorkforceHeader } from "../workforce-header";

export default function LeaveGranterPage() {
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;
  const [year, setYear] = useState(2026);

  const employees = useQuery(
    api.employees.list,
    workspaceId ? { workspaceId } : "skip",
  );
  const grants = useQuery(
    api.workforceAdmin.listLeaveGrants,
    workspaceId ? { workspaceId, year } : "skip",
  );
  const grantLeave = useMutation(api.workforceAdmin.grantLeave);
  const deleteGrant = useMutation(api.workforceAdmin.deleteLeaveGrant);

  const [showGrant, setShowGrant] = useState(false);
  const [employeeId, setEmployeeId] = useState("");
  const [grantType, setGrantType] = useState("Monthly");
  const [leaveType, setLeaveType] = useState("Casual Leave");
  const [scheme, setScheme] = useState("General Leave Scheme");
  const [days, setDays] = useState("1");
  const [remarks, setRemarks] = useState("");
  const [saving, setSaving] = useState(false);

  const handleGrant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspaceId) return;
    const targetEmp = (employeeId || employees?.[0]?._id) as
      | Id<"employees">
      | undefined;
    const d = Number.parseFloat(days) || 0;
    if (!targetEmp || d <= 0) return;
    setSaving(true);
    try {
      await grantLeave({
        workspaceId,
        year,
        grantType,
        leaveType,
        scheme,
        employeeId: targetEmp,
        days: d,
        remarks: remarks.trim() || undefined,
      });
      toast.success("Leave granted and balance updated.");
      setShowGrant(false);
      setDays("1");
      setRemarks("");
    } catch (err: any) {
      toast.error(err?.message ?? "Failed to grant leave.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <WorkforceHeader currentCategory="leave" currentPageTitle="Leave Granter" />
      <div className="mx-4 sm:mx-8 mt-4 space-y-4 pb-12">
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs bg-white"
            >
              <option value={2026}>Jan 2026 - Dec 2026</option>
              <option value={2025}>Jan 2025 - Dec 2025</option>
            </select>
          </div>
          <button
            type="button"
            onClick={() => setShowGrant(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#3557CA] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8]"
          >
            <Plus className="h-3.5 w-3.5" /> Grant Leave
          </button>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Employee Name</th>
                <th className="px-4 py-2.5 font-semibold">Leave Type</th>
                <th className="px-4 py-2.5 font-semibold">Frequency</th>
                <th className="px-4 py-2.5 font-semibold">Scheme</th>
                <th className="px-4 py-2.5 font-semibold text-right">Days</th>
                <th className="px-4 py-2.5 font-semibold">Granted On</th>
                <th className="px-4 py-2.5 font-semibold text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {grants === undefined ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center">
                    <Loader2 className="h-5 w-5 animate-spin text-blue-600 mx-auto" />
                  </td>
                </tr>
              ) : grants.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400">
                    No leave grants recorded for {year}.
                  </td>
                </tr>
              ) : (
                grants.map((g: any) => (
                  <tr key={g._id} className="hover:bg-slate-50/50">
                    <td className="px-4 py-2.5 font-medium text-slate-800">
                      {g.employeeName}
                    </td>
                    <td className="px-4 py-2.5">{g.leaveType}</td>
                    <td className="px-4 py-2.5">{g.grantType}</td>
                    <td className="px-4 py-2.5 text-slate-500">{g.scheme}</td>
                    <td className="px-4 py-2.5 text-right font-semibold">
                      {g.days}
                    </td>
                    <td className="px-4 py-2.5 text-slate-500">
                      {new Date(g.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          workspaceId &&
                          deleteGrant({ workspaceId, id: g._id })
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

      {showGrant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Grant Leave ({year})
              </h3>
              <button
                type="button"
                onClick={() => setShowGrant(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleGrant} className="p-5 space-y-3.5">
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
                    Leave Type
                  </label>
                  <select
                    value={leaveType}
                    onChange={(e) => setLeaveType(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs bg-white"
                  >
                    <option value="Casual Leave">Casual Leave</option>
                    <option value="Sick Leave">Sick Leave</option>
                    <option value="Earned Leave">Earned Leave</option>
                    <option value="Restricted Holiday">
                      Restricted Holiday
                    </option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Frequency
                  </label>
                  <select
                    value={grantType}
                    onChange={(e) => setGrantType(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs bg-white"
                  >
                    <option value="Monthly">Monthly</option>
                    <option value="Quarterly">Quarterly</option>
                    <option value="Annual">Annual</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Days *
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  value={days}
                  onChange={(e) => setDays(e.target.value)}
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
                  onClick={() => setShowGrant(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {saving ? "Granting..." : "Grant"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
