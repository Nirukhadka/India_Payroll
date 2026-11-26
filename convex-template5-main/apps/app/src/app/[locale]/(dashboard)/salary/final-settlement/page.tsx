"use client";

import { downloadFnfStatementPdf } from "@/lib/fnf-pdf";
import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { CheckCircle2, Download, FileText, Loader2 } from "lucide-react";

const fmtInr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

export default function EmployeeFinalSettlementPage() {
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;

  const settlement = useQuery(
    api.fnfSettlement.getMyFnfSettlement,
    workspaceId ? { workspaceId } : "skip",
  );

  if (settlement === undefined) {
    return (
      <div className="flex items-center justify-center gap-2 p-12 text-sm text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
        Loading your Full &amp; Final settlement...
      </div>
    );
  }

  if (settlement === null) {
    return (
      <div className="mx-auto max-w-3xl p-6">
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center shadow-sm">
          <FileText className="mx-auto mb-3 h-10 w-10 text-slate-300" />
          <h1 className="text-lg font-semibold text-slate-900">
            Full &amp; Final Settlement
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            No approved or paid Full &amp; Final settlement is available for
            your account yet.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Full &amp; Final Settlement
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Last Working Day: <strong>{settlement.leavingDate}</strong> ·
            Status:{" "}
            <span className="font-semibold text-blue-700">
              {settlement.clearanceStatus}
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => downloadFnfStatementPdf(settlement)}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          <Download className="h-4 w-4" />
          Download Settlement Statement
        </button>
      </div>

      {settlement.clearanceStatus === "PAID" && (
        <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          <div>
            <strong>Payment Confirmed:</strong>{" "}
            {settlement.paymentMode ?? "Bank Transfer"}
            {settlement.paymentReference
              ? ` · Reference: ${settlement.paymentReference}`
              : ""}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-emerald-700">
            Approved Earnings
          </h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-600">Exit Month Unpaid Salary</dt>
              <dd className="font-medium">
                {fmtInr(settlement.exitMonthSalaryPayable)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">
                Leave Encashment ({settlement.earnedLeaveDaysBalance} days)
              </dt>
              <dd className="font-medium">
                {fmtInr(settlement.leaveEncashmentAmount)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">Gratuity</dt>
              <dd className="font-medium">
                {fmtInr(settlement.gratuityAmount)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">Approved Incentives</dt>
              <dd className="font-medium">
                {fmtInr(settlement.approvedIncentivesAmount ?? 0)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">Bonus / Ex-Gratia</dt>
              <dd className="font-medium">
                {fmtInr(settlement.bonusOrExGratia)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">Reimbursements</dt>
              <dd className="font-medium">
                {fmtInr(settlement.reimbursementsPayable ?? 0)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 font-semibold text-slate-900">
              <dt>Total Earnings</dt>
              <dd>{fmtInr(settlement.grossPayable)}</dd>
            </div>
          </dl>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-rose-700">
            Approved Deductions
          </h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-600">
                Notice Recovery ({settlement.noticePeriodShortfallDays} days)
              </dt>
              <dd className="font-medium">
                {fmtInr(settlement.noticePayDeduction)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">Loan Recovery</dt>
              <dd className="font-medium">
                {fmtInr(settlement.outstandingLoanRecovery)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">Statutory Deductions</dt>
              <dd className="font-medium">
                {fmtInr(settlement.statutoryDeductionsTotal ?? 0)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">Other Deductions</dt>
              <dd className="font-medium">
                {fmtInr(settlement.otherDeductions)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 font-semibold text-slate-900">
              <dt>Total Deductions</dt>
              <dd>{fmtInr(settlement.totalDeductions)}</dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="flex items-center justify-between rounded-xl bg-slate-900 px-6 py-4 text-white shadow-sm">
        <span className="text-sm font-medium">Net Settlement Payable</span>
        <span className="text-2xl font-bold">
          {fmtInr(settlement.netSettlementPayable)}
        </span>
      </div>
    </div>
  );
}
