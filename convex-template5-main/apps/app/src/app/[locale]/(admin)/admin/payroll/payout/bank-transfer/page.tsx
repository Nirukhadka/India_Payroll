"use client";

import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { Landmark } from "lucide-react";
import { DataTable, EmptyState, downloadCsv } from "../../_components/payroll-parity-ui";
import {
  PayrollScreen,
  currentPeriod,
  inr,
  useWs,
} from "../../_shared/payroll-screen";

const FINAL = new Set(["processed", "finalized", "locked"]);

export default function BankTransferPage() {
  const ws = useWs();
  const data = useQuery(
    api.payrollLifecycle.getBankPayoutSummary,
    ws ? { workspaceId: ws, periodMonth: currentPeriod() } : "skip",
  );
  const processed = !!data?.hasRun && FINAL.has(data.runStatus ?? "");
  const rows = (data?.records ?? []).filter(
    (r) => r.paymentMode === "bank_transfer",
  );
  return (
    <PayrollScreen tab="payout" title="Bank Transfer">
      <div className="border-b border-[#E4E7EC]">
        <span className="inline-block border-b-2 border-[#3B5BDB] px-1 pb-1.5 text-[12px] font-medium text-[#3B5BDB]">
          Regular Payroll
        </span>
      </div>
      <div className="flex items-center justify-between rounded border border-[#E4E7EC] bg-gradient-to-r from-[#F3F0FF] via-white to-[#EEF8FD] px-4 py-2.5">
        <div className="flex items-center gap-3 text-[12px] text-[#5A6A7C]">
          <Landmark className="h-5 w-5 text-[#5B6CD9]" />
          Create and track bank transfer batches for this payroll.
        </div>
        <button
          type="button"
          disabled={!processed || rows.length === 0}
          title={
            processed
              ? "Download the bank transfer file (CSV). No money is moved."
              : "Available once this payroll is processed"
          }
          onClick={() =>
            downloadCsv(`bank-transfer-${currentPeriod()}.csv`, [
              ["Employee No", "Name", "Bank Name", "Account No", "IFSC", "Amount"],
              ...rows
                .filter((r) => r.remainingBalance > 0)
                .map((r) => [
                  r.employeeCode,
                  r.employeeName,
                  r.bankName,
                  r.bankAccountNumberRaw,
                  r.ifscCode,
                  r.remainingBalance.toFixed(2),
                ]),
            ])
          }
          className="rounded-full bg-[#3B5BDB] px-4 py-1.5 text-[12px] font-medium text-white disabled:opacity-50"
        >
          Create Bank Transfer
        </button>
      </div>
      {data === undefined ? (
        <div className="text-[12px] text-[#8A96A8]">Loading...</div>
      ) : !processed ? (
        <EmptyState
          title="Payroll not processed yet"
          subtitle="Bank transfer becomes available once this Payroll is processed."
        />
      ) : (
        <DataTable
          columns={[
            "Employee No",
            "Name",
            "Bank Name",
            "Account No",
            "IFSC",
            "Net Pay",
            "Status",
          ]}
          total={rows.length}
          empty={<EmptyState title="No records to view" />}
        >
          {rows.map((r) => (
            <tr key={r.payrollItemId}>
              <td className="px-3 py-2">{r.employeeCode}</td>
              <td className="px-3 py-2">{r.employeeName}</td>
              <td className="px-3 py-2">{r.bankName}</td>
              <td className="px-3 py-2">{r.bankAccountNumberMasked}</td>
              <td className="px-3 py-2">{r.ifscCode}</td>
              <td className="px-3 py-2">{inr(r.netSalary, true)}</td>
              <td className="px-3 py-2">{r.paymentStatus}</td>
            </tr>
          ))}
        </DataTable>
      )}
    </PayrollScreen>
  );
}
