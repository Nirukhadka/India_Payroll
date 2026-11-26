"use client";

import {
  type EditingSettlement,
  FnfSettlementWizard,
  type WizardEmployeeOption,
} from "@/components/fnf-settlement-wizard";
import { downloadFnfStatementPdf } from "@/lib/fnf-pdf";
import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import {
  Banknote,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  FileText,
  Loader2,
  Lock,
  Plus,
  Search,
  Unlock,
  X,
  XCircle,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { PayrollHeader } from "../payroll-header";

const fmtInr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

const STATUS_BADGES: Record<string, string> = {
  DRAFT: "bg-slate-100 text-slate-700",
  DEPT_CLEARANCE_PENDING: "bg-amber-50 text-amber-700",
  APPROVED: "bg-blue-50 text-blue-700",
  PAID: "bg-emerald-50 text-emerald-700",
  CANCELLED: "bg-rose-50 text-rose-700",
};

export default function FinalSettlementPage() {
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;
  const activeWorkspace = workspaces.find((w) => w._id === workspaceId);

  const [search, setSearch] = useState("");
  const [monthFilter, setMonthFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [wizardOpen, setWizardOpen] = useState(false);
  const [editingSettlement, setEditingSettlement] =
    useState<EditingSettlement | null>(null);
  const [viewingSettlementId, setViewingSettlementId] =
    useState<Id<"fnfSettlements"> | null>(null);
  const [payoutTargetId, setPayoutTargetId] =
    useState<Id<"fnfSettlements"> | null>(null);
  const [paymentMode, setPaymentMode] = useState("NEFT / Bank Transfer");
  const [paymentReference, setPaymentReference] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const settlements = useQuery(
    api.fnfSettlement.listFnfSettlements,
    workspaceId ? { workspaceId } : "skip",
  );
  const employees = useQuery(
    api.employees.list,
    workspaceId ? { workspaceId } : "skip",
  );
  const inactiveEmployees = useQuery(
    api.employees.list,
    workspaceId ? { workspaceId, status: "inactive" } : "skip",
  );

  const viewingStatement = useQuery(
    api.fnfSettlement.getFnfSettlementStatement,
    workspaceId && viewingSettlementId
      ? { workspaceId, settlementId: viewingSettlementId }
      : "skip",
  );

  const approveMutation = useMutation(api.fnfSettlement.approveFnfSettlement);
  const payoutMutation = useMutation(api.fnfSettlement.recordFnfPayout);
  const cancelMutation = useMutation(api.fnfSettlement.cancelFnfSettlement);
  const toggleLockMutation = useMutation(api.fnfSettlement.toggleFnfLock);

  const allEmployees = useMemo(() => {
    const map = new Map<string, WizardEmployeeOption>();
    for (const e of [...(employees ?? []), ...(inactiveEmployees ?? [])]) {
      map.set(e._id, e as WizardEmployeeOption);
    }
    return Array.from(map.values());
  }, [employees, inactiveEmployees]);

  const activeSettlementEmployeeIds = useMemo(() => {
    const set = new Set<string>();
    for (const s of settlements ?? []) {
      if (s.clearanceStatus !== "CANCELLED") {
        set.add(s.employeeId);
      }
    }
    return set;
  }, [settlements]);

  const filteredSettlements = useMemo(() => {
    if (!settlements) return [];
    const q = search.trim().toLowerCase();
    return settlements.filter((s) => {
      if (statusFilter !== "ALL" && s.clearanceStatus !== statusFilter) {
        return false;
      }
      if (monthFilter) {
        const refDate = s.settlementDate ?? s.leavingDate;
        if (!refDate.startsWith(monthFilter)) return false;
      }
      if (q) {
        const name = (s.employeeName ?? "").toLowerCase();
        const code = (s.employeeIdNumber ?? "").toLowerCase();
        if (!name.includes(q) && !code.includes(q)) return false;
      }
      return true;
    });
  }, [settlements, search, monthFilter, statusFilter]);

  const handleApprove = async (id: Id<"fnfSettlements">) => {
    if (!workspaceId) return;
    setBusyId(id);
    try {
      await approveMutation({ workspaceId, settlementId: id });
      toast.success("Settlement approved.");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Approval failed.");
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleLock = async (
    id: Id<"fnfSettlements">,
    currentlyLocked: boolean,
  ) => {
    if (!workspaceId) return;
    setBusyId(id);
    try {
      await toggleLockMutation({
        workspaceId,
        settlementId: id,
        lock: !currentlyLocked,
      });
      toast.success(
        !currentlyLocked ? "Settlement locked." : "Settlement unlocked.",
      );
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Lock toggle failed.");
    } finally {
      setBusyId(null);
    }
  };

  const handleCancel = async (id: Id<"fnfSettlements">) => {
    if (!workspaceId) return;
    setBusyId(id);
    try {
      await cancelMutation({
        workspaceId,
        settlementId: id,
        cancellationReason: "Cancelled by Payroll Admin",
      });
      toast.success("Settlement cancelled.");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Cancellation failed.");
    } finally {
      setBusyId(null);
    }
  };

  const handleRecordPayout = async () => {
    if (!workspaceId || !payoutTargetId) return;
    setBusyId(payoutTargetId);
    try {
      await payoutMutation({
        workspaceId,
        settlementId: payoutTargetId,
        paymentMode,
        paymentReference,
      });
      toast.success("F&F payout recorded and settlement locked.");
      setPayoutTargetId(null);
      setPaymentReference("");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Payout failed.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDownloadRow = (row: NonNullable<typeof settlements>[number]) => {
    downloadFnfStatementPdf({
      workspaceName: activeWorkspace?.name ?? "IndiaPay Workspace",
      employeeName: row.employeeName,
      employeeIdNumber: row.employeeIdNumber,
      department: row.department,
      designation: row.designation,
      joiningDate: row.joiningDate,
      leavingDate: row.leavingDate,
      settlementDate: row.settlementDate,
      reasonForLeaving: row.reasonForLeaving,
      clearanceStatus: row.clearanceStatus,
      serviceTenureYears: row.serviceTenureYears,
      lastDrawnBasicSalary: row.lastDrawnBasicSalary,
      exitMonthSalaryPayable: row.exitMonthSalaryPayable,
      leaveEncashmentAmount: row.leaveEncashmentAmount,
      earnedLeaveDaysBalance: row.earnedLeaveDaysBalance,
      gratuityAmount: row.gratuityAmount,
      approvedIncentivesAmount: row.approvedIncentivesAmount,
      bonusOrExGratia: row.bonusOrExGratia,
      employerNoticeCompensation: row.employerNoticeCompensation,
      reimbursementsPayable: row.reimbursementsPayable,
      otherPayableAmount: row.otherPayableAmount,
      grossPayable: row.grossPayable,
      noticePayDeduction: row.noticePayDeduction,
      noticePeriodShortfallDays: row.noticePeriodShortfallDays,
      outstandingLoanRecovery: row.outstandingLoanRecovery,
      statutoryDeductionsTotal: row.statutoryDeductionsTotal,
      statutoryBreakdown: row.statutoryBreakdown,
      otherDeductions: row.otherDeductions,
      totalDeductions: row.totalDeductions,
      netSettlementPayable: row.netSettlementPayable,
      regularPayrollAlreadyPaidGross: row.regularPayrollAlreadyPaidGross,
      paymentMode: row.paymentMode,
      paymentReference: row.paymentReference,
    });
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <PayrollHeader currentTab="inputs" currentSubTitle="Final Settlement" />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Full &amp; Final Settlement
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Calculate, reconcile, approve, lock, and settle exiting employee
              dues without payroll overlap.
            </p>
          </div>
          <button
            type="button"
            disabled={!workspaceId}
            onClick={() => {
              setEditingSettlement(null);
              setWizardOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Settle Employee
          </button>
        </div>

        {/* Filters */}
        <div className="mb-5 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-4">
          <div className="relative sm:col-span-2">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by employee name or ID..."
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <input
              type="month"
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              aria-label="Filter by settlement month"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by settlement status"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="ALL">All Statuses</option>
              <option value="DRAFT">Draft</option>
              <option value="DEPT_CLEARANCE_PENDING">Clearance Pending</option>
              <option value="APPROVED">Approved</option>
              <option value="PAID">Paid</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          {settlements === undefined ? (
            <div className="flex items-center justify-center gap-2 p-12 text-sm text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
              Loading Full &amp; Final settlements...
            </div>
          ) : filteredSettlements.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 text-center">
              <FileText className="mb-3 h-10 w-10 text-slate-300" />
              <h3 className="text-sm font-semibold text-slate-900">
                No Full &amp; Final settlements found
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Click &ldquo;Settle Employee&rdquo; to initiate a 6-step F&amp;F
                settlement calculation.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Employee</th>
                    <th className="px-4 py-3">Leaving / Settlement</th>
                    <th className="px-4 py-3 text-right">Gross Payable</th>
                    <th className="px-4 py-3 text-right">Deductions</th>
                    <th className="px-4 py-3 text-right">Net Payable</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredSettlements.map((row) => {
                    const locked = Boolean(row.isLocked);
                    const isPaid = row.clearanceStatus === "PAID";
                    const isCancelled = row.clearanceStatus === "CANCELLED";
                    const canApprove =
                      row.clearanceStatus === "DRAFT" ||
                      row.clearanceStatus === "DEPT_CLEARANCE_PENDING";
                    const canPayout = row.clearanceStatus === "APPROVED";
                    const canEdit = !locked && !isPaid && !isCancelled;

                    return (
                      <tr key={row._id} className="hover:bg-slate-50/80">
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-900">
                            {row.employeeName}
                          </div>
                          <div className="text-xs text-slate-500">
                            {row.employeeIdNumber} · {row.department}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          <div>LWD: {row.leavingDate}</div>
                          <div className="text-slate-400">
                            Settle: {row.settlementDate ?? row.leavingDate}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right font-medium text-slate-900">
                          {fmtInr(row.grossPayable)}
                        </td>
                        <td className="px-4 py-3 text-right text-rose-600">
                          {fmtInr(row.totalDeductions)}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-slate-900">
                          {fmtInr(row.netSettlementPayable)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                STATUS_BADGES[row.clearanceStatus] ??
                                "bg-slate-100 text-slate-700"
                              }`}
                            >
                              {row.clearanceStatus}
                            </span>
                            {locked && (
                              <Lock
                                className="h-3.5 w-3.5 text-amber-600"
                                aria-label="Locked"
                              />
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              title="View Statement"
                              onClick={() => setViewingSettlementId(row._id)}
                              className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              title="Download PDF"
                              onClick={() => handleDownloadRow(row)}
                              className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                            >
                              <Download className="h-4 w-4" />
                            </button>
                            {canEdit && (
                              <button
                                type="button"
                                title="Edit Settlement"
                                onClick={() => {
                                  setEditingSettlement(row);
                                  setWizardOpen(true);
                                }}
                                className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-600"
                              >
                                <Edit3 className="h-4 w-4" />
                              </button>
                            )}
                            {canApprove && (
                              <button
                                type="button"
                                disabled={busyId === row._id}
                                title="Approve Settlement"
                                onClick={() => handleApprove(row._id)}
                                className="rounded p-1.5 text-blue-600 hover:bg-blue-50 disabled:opacity-40"
                              >
                                <CheckCircle2 className="h-4 w-4" />
                              </button>
                            )}
                            {canPayout && (
                              <button
                                type="button"
                                disabled={busyId === row._id}
                                title="Record Payout"
                                onClick={() => setPayoutTargetId(row._id)}
                                className="rounded p-1.5 text-emerald-600 hover:bg-emerald-50 disabled:opacity-40"
                              >
                                <Banknote className="h-4 w-4" />
                              </button>
                            )}
                            {!isPaid && !isCancelled && (
                              <button
                                type="button"
                                disabled={busyId === row._id}
                                title={locked ? "Unlock" : "Lock"}
                                onClick={() =>
                                  handleToggleLock(row._id, locked)
                                }
                                className="rounded p-1.5 text-amber-600 hover:bg-amber-50 disabled:opacity-40"
                              >
                                {locked ? (
                                  <Unlock className="h-4 w-4" />
                                ) : (
                                  <Lock className="h-4 w-4" />
                                )}
                              </button>
                            )}
                            {canEdit && (
                              <button
                                type="button"
                                disabled={busyId === row._id}
                                title="Cancel Settlement"
                                onClick={() => handleCancel(row._id)}
                                className="rounded p-1.5 text-rose-600 hover:bg-rose-50 disabled:opacity-40"
                              >
                                <XCircle className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {wizardOpen && workspaceId && (
        <FnfSettlementWizard
          workspaceId={workspaceId}
          employees={allEmployees}
          activeSettlementEmployeeIds={activeSettlementEmployeeIds}
          editingSettlement={editingSettlement}
          onClose={() => {
            setWizardOpen(false);
            setEditingSettlement(null);
          }}
          onSuccess={() => {
            setWizardOpen(false);
            setEditingSettlement(null);
          }}
        />
      )}

      {/* Payout Modal */}
      {payoutTargetId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-slate-900">
              Record F&amp;F Settlement Payout
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Recording payout will lock this settlement, close recovered loans,
              mark included incentives/reimbursements as paid, and mark the
              employee as exited.
            </p>
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Payment Mode
                </label>
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="NEFT / Bank Transfer">
                    NEFT / Bank Transfer
                  </option>
                  <option value="IMPS / RTGS">IMPS / RTGS</option>
                  <option value="Cheque">Cheque</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Payment / UTR Reference *
                </label>
                <input
                  type="text"
                  value={paymentReference}
                  onChange={(e) => setPaymentReference(e.target.value)}
                  placeholder="e.g., UTR20261215001"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPayoutTargetId(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!paymentReference.trim() || busyId === payoutTargetId}
                onClick={handleRecordPayout}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                Confirm Payout
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Statement Preview Modal */}
      {viewingSettlementId && viewingStatement && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  {viewingStatement.employeeName} — F&amp;F Statement
                </h3>
                <p className="text-xs text-slate-500">
                  {viewingStatement.employeeIdNumber} ·{" "}
                  {viewingStatement.department} · LWD{" "}
                  {viewingStatement.leavingDate}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingSettlementId(null)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
              <div className="space-y-1.5 rounded-lg border border-slate-200 p-3">
                <div className="text-xs font-semibold uppercase text-emerald-700">
                  Earnings
                </div>
                <div className="flex justify-between">
                  <span>Exit Salary</span>
                  <span>{fmtInr(viewingStatement.exitMonthSalaryPayable)}</span>
                </div>
                <div className="flex justify-between">
                  <span>
                    Leave Encashment ({viewingStatement.earnedLeaveDaysBalance}
                    d)
                  </span>
                  <span>{fmtInr(viewingStatement.leaveEncashmentAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Gratuity</span>
                  <span>{fmtInr(viewingStatement.gratuityAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Approved Incentives</span>
                  <span>
                    {fmtInr(viewingStatement.approvedIncentivesAmount ?? 0)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Reimbursements</span>
                  <span>
                    {fmtInr(viewingStatement.reimbursementsPayable ?? 0)}
                  </span>
                </div>
                <div className="flex justify-between border-t pt-1 font-semibold">
                  <span>Gross Payable</span>
                  <span>{fmtInr(viewingStatement.grossPayable)}</span>
                </div>
              </div>

              <div className="space-y-1.5 rounded-lg border border-slate-200 p-3">
                <div className="text-xs font-semibold uppercase text-rose-700">
                  Deductions
                </div>
                <div className="flex justify-between">
                  <span>Notice Recovery</span>
                  <span>{fmtInr(viewingStatement.noticePayDeduction)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Loan Recovery</span>
                  <span>
                    {fmtInr(viewingStatement.outstandingLoanRecovery)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Statutory Deductions</span>
                  <span>
                    {fmtInr(viewingStatement.statutoryDeductionsTotal ?? 0)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Other Deductions</span>
                  <span>{fmtInr(viewingStatement.otherDeductions)}</span>
                </div>
                <div className="flex justify-between border-t pt-1 font-semibold">
                  <span>Total Deductions</span>
                  <span>{fmtInr(viewingStatement.totalDeductions)}</span>
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between rounded-lg bg-slate-900 px-4 py-3 text-white">
              <span className="text-sm">Net Settlement Payable</span>
              <span className="text-lg font-bold">
                {fmtInr(viewingStatement.netSettlementPayable)}
              </span>
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => downloadFnfStatementPdf(viewingStatement)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                <Download className="h-4 w-4" /> Download PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
