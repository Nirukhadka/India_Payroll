"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import { CheckCircle2, Loader2, Unlock, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { PayrollHeader } from "../payroll-header";

export default function ReleaseSalaryPage() {
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;
  const [periodMonth, setPeriodMonth] = useState("2026-11");
  const [statusFilter, setStatusFilter] = useState("all");

  const rows = useQuery(
    api.payrollInputsBatch2.listStopSalary,
    workspaceId ? { workspaceId, periodMonth } : "skip",
  );
  const releaseSalary = useMutation(api.payrollInputsBatch2.releaseStopSalary);

  const [releaseTarget, setReleaseTarget] = useState<any | null>(null);
  const [releasedMonth, setReleasedMonth] = useState("2026-11");
  const [releasedReason, setReleasedReason] = useState("");
  const [saving, setSaving] = useState(false);

  const filtered = (rows ?? []).filter(
    (r: any) => statusFilter === "all" || r.status === statusFilter,
  );

  const handleRelease = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspaceId || !releaseTarget || !releasedReason.trim()) return;
    setSaving(true);
    try {
      await releaseSalary({
        workspaceId,
        id: releaseTarget._id,
        releasedMonth,
        releasedReason: releasedReason.trim(),
      });
      toast.success("Salary released.");
      setReleaseTarget(null);
      setReleasedReason("");
    } catch (err: any) {
      toast.error(err?.message ?? "Failed to release salary.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <PayrollHeader currentTab="inputs" currentSubTitle="Release Salary" />
      <div className="mx-4 sm:mx-8 mt-4 space-y-4 pb-12">
        <div className="flex flex-wrap items-center gap-4 rounded-lg border border-[#E2E8F0] bg-white p-4">
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-600">
              Hold Month:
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
              Released:
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs bg-white"
            >
              <option value="all">All</option>
              <option value="stopped">Held / Stopped</option>
              <option value="released">Released</option>
            </select>
          </div>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Employee</th>
                <th className="px-4 py-2.5 font-semibold">Hold Payroll</th>
                <th className="px-4 py-2.5 font-semibold">Hold Reason</th>
                <th className="px-4 py-2.5 font-semibold">Released Month</th>
                <th className="px-4 py-2.5 font-semibold">Released Reason</th>
                <th className="px-4 py-2.5 font-semibold">Status</th>
                <th className="px-4 py-2.5 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows === undefined ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center">
                    <Loader2 className="h-5 w-5 animate-spin text-blue-600 mx-auto" />
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400">
                    Total Items: 0
                  </td>
                </tr>
              ) : (
                filtered.map((r: any) => (
                  <tr key={r._id} className="hover:bg-slate-50/50">
                    <td className="px-4 py-2.5 font-medium text-slate-800">
                      {r.employeeName}
                    </td>
                    <td className="px-4 py-2.5">{r.periodMonth}</td>
                    <td className="px-4 py-2.5">{r.reason}</td>
                    <td className="px-4 py-2.5">{r.releasedMonth || "—"}</td>
                    <td className="px-4 py-2.5">{r.releasedReason || "—"}</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`rounded px-2 py-0.5 text-[11px] font-semibold uppercase ${
                          r.status === "released"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {r.status === "stopped" ? (
                        <button
                          type="button"
                          onClick={() => setReleaseTarget(r)}
                          className="inline-flex items-center gap-1 rounded bg-[#3557CA] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#2a46a8]"
                        >
                          <Unlock className="h-3 w-3" /> Release
                        </button>
                      ) : (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 inline" />
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {releaseTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Release Salary — {releaseTarget.employeeName}
              </h3>
              <button
                type="button"
                onClick={() => setReleaseTarget(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleRelease} className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Release Month *
                </label>
                <input
                  type="month"
                  value={releasedMonth}
                  onChange={(e) => setReleasedMonth(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Release Reason *
                </label>
                <input
                  type="text"
                  value={releasedReason}
                  onChange={(e) => setReleasedReason(e.target.value)}
                  placeholder="e.g., Clearance completed"
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReleaseTarget(null)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {saving ? "Releasing..." : "Confirm Release"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
