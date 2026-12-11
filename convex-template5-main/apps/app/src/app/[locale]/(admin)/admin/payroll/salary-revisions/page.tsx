"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { Loader2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { PayrollHeader } from "../payroll-header";

export default function SalaryRevisionsPage() {
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;
  const [statusFilter, setStatusFilter] = useState("PENDING");
  const [employeeFilter, setEmployeeFilter] = useState("ALL");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);

  const employees = useQuery(
    api.employees.list,
    workspaceId ? { workspaceId } : "skip",
  );

  const revisions = useQuery(
    api.payrollRevisionsHelper.listSalaryRevisions,
    workspaceId ? { workspaceId } : "skip",
  );
  const approveRevision = useMutation(api.payrollRevisionsHelper.approveSalaryRevision);
  const rejectRevision = useMutation(api.payrollRevisionsHelper.rejectSalaryRevision);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const rows = useMemo(() => {
    if (!revisions) return [];
    const statusMap: Record<string, string> = {
      PENDING: "pending_approval",
      APPROVED: "approved",
      REJECTED: "rejected",
    };
    const targetStatus = statusMap[statusFilter] ?? "pending_approval";
    const empById = new Map((employees ?? []).map((e) => [e._id, e]));

    return revisions
      .filter((r) => r.status === targetStatus)
      .filter((r) => employeeFilter === "ALL" || r.employeeId === employeeFilter)
      .map((r) => {
        const emp = empById.get(r.employeeId);
        const pct =
          r.previousGrossSalary > 0
            ? Number((((r.revisedGrossSalary - r.previousGrossSalary) / r.previousGrossSalary) * 100).toFixed(2))
            : 0;
        return {
          _id: r._id,
          empNo: emp ? emp._id.slice(-6).toUpperCase() : "—",
          empName: emp ? `${emp.firstName} ${emp.lastName}` : ("employeeName" in r ? String(r.employeeName) : "Unknown"),
          revisedDate: new Date(r.createdAt).toISOString().slice(0, 10),
          effectiveDate: r.effectiveDate,
          arrearEffectiveDate: r.arrearEffectiveDate ?? "—",
          payoutDate: r.payoutDate ?? "—",
          revisedSalary: r.revisedGrossSalary,
          pct,
          status: r.status === "pending_approval" ? "PENDING" : r.status.toUpperCase(),
        };
      });
  }, [revisions, employees, statusFilter, employeeFilter]);

  const handleBulkApprove = async () => {
    if (!workspaceId || selectedIds.length === 0) return;
    setIsSubmitting(true);
    try {
      for (const id of selectedIds) {
        await approveRevision({ workspaceId, revisionId: id as Id<"salaryRevisions"> });
      }
      toast.success(`Approved ${selectedIds.length} salary revision(s).`);
      setSelectedIds([]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to approve revision(s).");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBulkReject = async () => {
    if (!workspaceId || selectedIds.length === 0) return;
    const reason = window.prompt("Enter mandatory rejection reason:")?.trim();
    if (!reason) {
      toast.error("Rejection reason is required.");
      return;
    }
    setIsSubmitting(true);
    try {
      for (const id of selectedIds) {
        await rejectRevision({ workspaceId, revisionId: id as Id<"salaryRevisions">, reason });
      }
      toast.success(`Rejected ${selectedIds.length} salary revision(s).`);
      setSelectedIds([]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to reject revision(s).");
    } finally {
      setIsSubmitting(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(rows.length / 10));
  const pagedRows = rows.slice((page - 1) * 10, page * 10);

  const allSelected =
    pagedRows.length > 0 && pagedRows.every((r) => selectedIds.includes(r._id));

  const toggleAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(pagedRows.map((r) => r._id));
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <PayrollHeader currentTab="inputs" currentSubTitle="Salary Revisions" />
      <div className="mx-4 sm:mx-8 mt-4 space-y-4 pb-12">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-white p-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <label htmlFor="rev-status" className="text-xs font-semibold text-slate-600">
                Status:
              </label>
              <select
                id="rev-status"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setSelectedIds([]);
                  setPage(1);
                }}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs bg-white"
              >
                <option value="PENDING">PENDING</option>
                <option value="APPROVED">APPROVED</option>
                <option value="REJECTED">REJECTED</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="rev-employee" className="text-xs font-semibold text-slate-600">
                Employee:
              </label>
              <select
                id="rev-employee"
                value={employeeFilter}
                onChange={(e) => {
                  setEmployeeFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs bg-white"
              >
                <option value="ALL">All</option>
                {(employees ?? []).map((emp) => (
                  <option key={emp._id} value={emp._id}>
                    {emp.firstName} {emp.lastName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={selectedIds.length === 0 || isSubmitting}
              onClick={handleBulkApprove}
              className="rounded bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-40"
            >
              Approve
            </button>
            <button
              type="button"
              disabled={selectedIds.length === 0 || isSubmitting}
              onClick={handleBulkReject}
              className="rounded border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-40"
            >
              Reject
            </button>
          </div>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-3 py-2.5">
                  <input
                    type="checkbox"
                    aria-label="Select all revisions"
                    checked={allSelected}
                    onChange={toggleAll}
                  />
                </th>
                <th className="px-3 py-2.5 font-semibold">#</th>
                <th className="px-3 py-2.5 font-semibold">Employee Number</th>
                <th className="px-3 py-2.5 font-semibold">Employee Name</th>
                <th className="px-3 py-2.5 font-semibold">Revised Date</th>
                <th className="px-3 py-2.5 font-semibold">Effective Date</th>
                <th className="px-3 py-2.5 font-semibold">Arrear Effective Date</th>
                <th className="px-3 py-2.5 font-semibold">Payout Date</th>
                <th className="px-3 py-2.5 font-semibold">Revised Salary</th>
                <th className="px-3 py-2.5 font-semibold">%</th>
                <th className="px-3 py-2.5 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {employees === undefined ? (
                <tr>
                  <td colSpan={11} className="p-8 text-center">
                    <Loader2 className="h-5 w-5 animate-spin text-blue-600 mx-auto" />
                  </td>
                </tr>
              ) : pagedRows.length === 0 ? (
                <tr>
                  <td colSpan={11} className="p-8 text-center text-slate-400">
                    Total Items: 0 · Selected Items: {selectedIds.length} ({statusFilter})
                  </td>
                </tr>
              ) : (
                pagedRows.map((r, idx) => (
                  <tr key={r._id}>
                    <td className="px-3 py-2">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(r._id)}
                        onChange={() =>
                          setSelectedIds((prev) =>
                            prev.includes(r._id)
                              ? prev.filter((id) => id !== r._id)
                              : [...prev, r._id],
                          )
                        }
                      />
                    </td>
                    <td className="px-3 py-2">{(page - 1) * 10 + idx + 1}</td>
                    <td className="px-3 py-2">{r.empNo}</td>
                    <td className="px-3 py-2 font-medium text-slate-800">{r.empName}</td>
                    <td className="px-3 py-2">{r.revisedDate}</td>
                    <td className="px-3 py-2">{r.effectiveDate}</td>
                    <td className="px-3 py-2">{r.arrearEffectiveDate}</td>
                    <td className="px-3 py-2">{r.payoutDate}</td>
                    <td className="px-3 py-2">₹{r.revisedSalary.toLocaleString("en-IN")}</td>
                    <td className="px-3 py-2">{r.pct.toFixed(1)}%</td>
                    <td className="px-3 py-2">{r.status}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <div>
            Total Items: {rows.length} · Selected Items: {selectedIds.length}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage(1)}
              className="rounded border border-slate-300 bg-white px-2.5 py-1 disabled:opacity-40"
            >
              First Page
            </button>
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded border border-slate-300 bg-white px-2.5 py-1 disabled:opacity-40"
            >
              Previous Page
            </button>
            <span>
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded border border-slate-300 bg-white px-2.5 py-1 disabled:opacity-40"
            >
              Next Page
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage(totalPages)}
              className="rounded border border-slate-300 bg-white px-2.5 py-1 disabled:opacity-40"
            >
              Last Page
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
