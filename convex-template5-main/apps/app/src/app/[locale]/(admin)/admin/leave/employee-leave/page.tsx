"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import ExcelJS from "exceljs";
import { Download, Loader2, Plus, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { WorkforceHeader } from "../workforce-header";

const LEAVE_TYPES = [
  "Casual Leave",
  "Sick Leave",
  "Earned Leave",
  "Restricted Holiday",
];

export default function EmployeeLeavePage() {
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;
  const [year, setYear] = useState(2026);
  const [empSearch, setEmpSearch] = useState("");
  const [selectedEmpId, setSelectedEmpId] = useState("");
  const [activeTab, setActiveTab] = useState<"overview" | "all">("overview");

  const employees = useQuery(
    api.employees.list,
    workspaceId ? { workspaceId } : "skip",
  );

  const filteredEmployees = useMemo(() => {
    const list = employees ?? [];
    if (!empSearch.trim()) return list;
    const q = empSearch.toLowerCase();
    return list.filter((e: any) =>
      `${e.firstName} ${e.lastName}`.toLowerCase().includes(q),
    );
  }, [employees, empSearch]);

  const effectiveEmpId = (selectedEmpId ||
    filteredEmployees[0]?._id) as Id<"employees"> | undefined;

  const data = useQuery(
    api.workforceAdmin.getEmployeeLeaveSummary,
    workspaceId && effectiveEmpId
      ? { workspaceId, employeeId: effectiveEmpId, year }
      : "skip",
  );
  const postTxn = useMutation(api.workforceAdmin.postLeaveTransaction);

  const [showPost, setShowPost] = useState(false);
  const [leaveType, setLeaveType] = useState("Casual Leave");
  const [txnType, setTxnType] = useState<"grant" | "avail" | "deduct" | "lapse">(
    "grant",
  );
  const [days, setDays] = useState("1");
  const [remarks, setRemarks] = useState("");
  const [saving, setSaving] = useState(false);

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspaceId || !effectiveEmpId) return;
    const d = Number.parseFloat(days) || 0;
    if (d <= 0) return;
    setSaving(true);
    try {
      await postTxn({
        workspaceId,
        employeeId: effectiveEmpId,
        year,
        leaveType,
        transactionType: txnType,
        days: d,
        remarks: remarks.trim() || undefined,
      });
      toast.success("Leave transaction posted.");
      setShowPost(false);
      setDays("1");
      setRemarks("");
    } catch (err: any) {
      toast.error(err?.message ?? "Failed to post transaction.");
    } finally {
      setSaving(false);
    }
  };

  const handleDownload = async () => {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Employee Leave");
    ws.addRow([
      "Code",
      "Leave Type",
      "O/B",
      "Granted",
      "Availed",
      "Applied",
      "Leave Deduction",
      "Lapsed",
      "Balance",
    ]);
    for (const r of data?.summary ?? []) {
      ws.addRow([
        r.code,
        r.leaveType,
        r.openingBalance,
        r.granted,
        r.availed,
        r.applied,
        r.deducted,
        r.lapsed,
        r.balance,
      ]);
    }
    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Employee_Leave_${year}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <WorkforceHeader currentCategory="leave" currentPageTitle="Employee Leave" />
      <div className="mx-4 sm:mx-8 mt-4 space-y-4 pb-12">
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs bg-white"
            >
              <option value={2026}>Jan 2026 - Dec 2026</option>
              <option value={2025}>Jan 2025 - Dec 2025</option>
            </select>
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-2" />
              <input
                type="text"
                value={empSearch}
                onChange={(e) => setEmpSearch(e.target.value)}
                placeholder="Search by Emp No/ Name"
                className="rounded-lg border border-slate-200 pl-8 pr-3 py-1.5 text-xs"
              />
            </div>
            <select
              value={effectiveEmpId ?? ""}
              onChange={(e) => setSelectedEmpId(e.target.value)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs bg-white min-w-[200px]"
            >
              {filteredEmployees.map((emp: any) => (
                <option key={emp._id} value={emp._id}>
                  {emp.firstName} {emp.lastName}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPost(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#3557CA] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8]"
            >
              <Plus className="h-3.5 w-3.5" /> Post Leave Transaction
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" /> Download
            </button>
          </div>
        </div>

        <div className="border-b border-slate-200 flex gap-6 px-1">
          <button
            type="button"
            onClick={() => setActiveTab("overview")}
            className={`pb-2.5 text-xs font-semibold border-b-2 ${
              activeTab === "overview"
                ? "border-[#3557CA] text-[#3557CA]"
                : "border-transparent text-slate-500"
            }`}
          >
            Overview
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("all")}
            className={`pb-2.5 text-xs font-semibold border-b-2 ${
              activeTab === "all"
                ? "border-[#3557CA] text-[#3557CA]"
                : "border-transparent text-slate-500"
            }`}
          >
            All Transactions ({data?.transactions?.length ?? 0})
          </button>
        </div>

        {activeTab === "overview" ? (
          <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Code</th>
                  <th className="px-4 py-2.5 font-semibold">Leave Type</th>
                  <th className="px-4 py-2.5 font-semibold text-right">O/B</th>
                  <th className="px-4 py-2.5 font-semibold text-right">
                    Granted
                  </th>
                  <th className="px-4 py-2.5 font-semibold text-right">
                    Availed
                  </th>
                  <th className="px-4 py-2.5 font-semibold text-right">
                    Applied
                  </th>
                  <th className="px-4 py-2.5 font-semibold text-right">
                    Leave Deduction
                  </th>
                  <th className="px-4 py-2.5 font-semibold text-right">
                    Lapsed
                  </th>
                  <th className="px-4 py-2.5 font-semibold text-right">
                    Balance
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data === undefined ? (
                  <tr>
                    <td colSpan={9} className="p-8 text-center">
                      <Loader2 className="h-5 w-5 animate-spin text-blue-600 mx-auto" />
                    </td>
                  </tr>
                ) : (
                  data.summary.map((row: any) => (
                    <tr key={row.code} className="hover:bg-slate-50/50">
                      <td className="px-4 py-2.5 font-semibold">{row.code}</td>
                      <td className="px-4 py-2.5">{row.leaveType}</td>
                      <td className="px-4 py-2.5 text-right">
                        {row.openingBalance}
                      </td>
                      <td className="px-4 py-2.5 text-right">{row.granted}</td>
                      <td className="px-4 py-2.5 text-right">{row.availed}</td>
                      <td className="px-4 py-2.5 text-right">{row.applied}</td>
                      <td className="px-4 py-2.5 text-right">{row.deducted}</td>
                      <td className="px-4 py-2.5 text-right">{row.lapsed}</td>
                      <td className="px-4 py-2.5 text-right font-semibold text-[#3557CA]">
                        {row.balance}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Date</th>
                  <th className="px-4 py-2.5 font-semibold">Leave Type</th>
                  <th className="px-4 py-2.5 font-semibold">Transaction</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Days</th>
                  <th className="px-4 py-2.5 font-semibold">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data?.transactions ?? []).length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-slate-400">
                      No transactions recorded.
                    </td>
                  </tr>
                ) : (
                  (data?.transactions ?? []).map((t: any) => (
                    <tr key={t._id}>
                      <td className="px-4 py-2.5">
                        {new Date(t.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-2.5">{t.leaveType}</td>
                      <td className="px-4 py-2.5 uppercase font-semibold">
                        {t.transactionType}
                      </td>
                      <td className="px-4 py-2.5 text-right">{t.days}</td>
                      <td className="px-4 py-2.5 text-slate-500">
                        {t.remarks || "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showPost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Post Leave Transaction
              </h3>
              <button
                type="button"
                onClick={() => setShowPost(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handlePost} className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Leave Type
                </label>
                <select
                  value={leaveType}
                  onChange={(e) => setLeaveType(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs bg-white"
                >
                  {LEAVE_TYPES.map((lt) => (
                    <option key={lt} value={lt}>
                      {lt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Transaction Type
                </label>
                <select
                  value={txnType}
                  onChange={(e) => setTxnType(e.target.value as any)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs bg-white"
                >
                  <option value="grant">Grant</option>
                  <option value="avail">Avail</option>
                  <option value="deduct">Deduct</option>
                  <option value="lapse">Lapse</option>
                </select>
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
                  onClick={() => setShowPost(false)}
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
