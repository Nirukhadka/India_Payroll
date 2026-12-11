"use client";

import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import {
  DataTable,
  EmptyState,
  FilterSelect,
  PrimaryButton,
  downloadCsv,
} from "../../_components/payroll-parity-ui";
import {
  HelpLinks,
  PayrollScreen,
  currentPeriod,
  inr,
  useWs,
} from "../../_shared/payroll-screen";

export default function ChequeCashPage() {
  const ws = useWs();
  const period = currentPeriod();
  const data = useQuery(
    api.payrollLifecycle.getBankPayoutSummary,
    ws ? { workspaceId: ws, periodMonth: period } : "skip",
  );
  const settle = useMutation(api.payrollLifecycle.recordPaymentSettlement);
  const [status, setStatus] = useState("all");
  const [type, setType] = useState<"cash" | "cheque">("cash");
  const [employee, setEmployee] = useState("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [paid, setPaid] = useState<Record<string, boolean>>({});
  const [remarks, setRemarks] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const all = (data?.records ?? []).filter((r) => r.paymentMode === type);
  const rows = all.filter(
    (r) =>
      (employee === "all" || r.employeeId === employee) &&
      (status === "all" ||
        (status === "paid") === (r.paymentStatus === "PAID")),
  );
  const isPaid = (r: (typeof rows)[number]) =>
    paid[r.payrollItemId] ?? r.paymentStatus === "PAID";
  const changed = rows.filter(
    (r) => paid[r.payrollItemId] && r.paymentStatus !== "PAID",
  );

  const report = (wantPaid: boolean) =>
    downloadCsv(`${type}-${wantPaid ? "paid" : "unpaid"}-${period}.csv`, [
      ["Employee No", "Name", "Net Pay", "Paid On"],
      ...all
        .filter((r) => (r.paymentStatus === "PAID") === wantPaid)
        .map((r) => [
          r.employeeCode,
          r.employeeName,
          r.netSalary,
          r.paidAt ? new Date(r.paidAt).toLocaleDateString("en-GB") : "",
        ]),
    ]);

  const save = async () => {
    if (!ws) return;
    setSaving(true);
    try {
      for (const r of changed)
        await settle({
          workspaceId: ws,
          payrollItemId: r.payrollItemId as Id<"payrollItems">,
          targetStatus: "PAID",
          paymentAmount: r.remainingBalance,
          paymentMode: type,
          evidenceReference: remarks[r.payrollItemId]?.trim() || `${type} paid`,
        });
      setPaid({});
    } catch (e) {
      alert((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <PayrollScreen
      tab="payout"
      title="Cheque / Cash Statement"
      help={
        <>
          <p>
            The <strong>Cheque/Cash Statement</strong> page enables you to track
            all employees who are paid by cash or cheque. You can also track
            whether the payment was made and the date on which the payment was
            made or the cheque was issued.
          </p>
          <HelpLinks page="Cheque/Cash Statement" />
        </>
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          <FilterSelect
            label="Status"
            value={status}
            onChange={setStatus}
            options={[
              { value: "all", label: "All" },
              { value: "paid", label: "Paid" },
              { value: "unpaid", label: "Unpaid" },
            ]}
          />
          <FilterSelect
            label="Payment Type"
            value={type}
            onChange={(v) => setType(v as "cash" | "cheque")}
            options={[
              { value: "cash", label: "Cash" },
              { value: "cheque", label: "Cheque" },
            ]}
          />
          <FilterSelect
            label="Employee"
            value={employee}
            onChange={setEmployee}
            options={[
              { value: "all", label: "All" },
              ...all.map((r) => ({
                value: r.employeeId,
                label: r.employeeName,
              })),
            ]}
          />
        </div>
        <label className="flex items-center gap-1.5 text-[12px]">
          <input
            type="checkbox"
            checked={rows.length > 0 && selected.size === rows.length}
            onChange={(e) =>
              setSelected(
                new Set(
                  e.target.checked ? rows.map((r) => r.payrollItemId) : [],
                ),
              )
            }
          />
          Select all employees across all pages for the selected filter criteria
        </label>
      </div>
      <DataTable
        columns={[
          "",
          "Employee No",
          "Name",
          "Net Pay",
          "Salary Paid",
          "Paid On",
          "Remarks",
        ]}
        total={rows.length}
        selected={selected.size}
        empty={<EmptyState title="No records to view" />}
      >
        {rows.map((r) => (
          <tr key={r.payrollItemId}>
            <td className="px-3 py-2">
              <input
                type="checkbox"
                checked={selected.has(r.payrollItemId)}
                onChange={() => {
                  const s = new Set(selected);
                  s.has(r.payrollItemId)
                    ? s.delete(r.payrollItemId)
                    : s.add(r.payrollItemId);
                  setSelected(s);
                }}
              />
            </td>
            <td className="px-3 py-2">{r.employeeCode}</td>
            <td className="px-3 py-2">{r.employeeName}</td>
            <td className="px-3 py-2">{inr(r.netSalary, true)}</td>
            <td className="px-3 py-2">
              <input
                type="checkbox"
                checked={isPaid(r)}
                disabled={r.paymentStatus === "PAID"}
                onChange={(e) =>
                  setPaid({ ...paid, [r.payrollItemId]: e.target.checked })
                }
              />
            </td>
            <td className="px-3 py-2">
              {r.paidAt ? new Date(r.paidAt).toLocaleDateString("en-GB") : ""}
            </td>
            <td className="px-3 py-2">
              <input
                value={remarks[r.payrollItemId] ?? r.paymentReference ?? ""}
                disabled={r.paymentStatus === "PAID"}
                onChange={(e) =>
                  setRemarks({ ...remarks, [r.payrollItemId]: e.target.value })
                }
                className="w-full rounded border border-[#CBD5E0] px-2 py-0.5 text-[12px]"
              />
            </td>
          </tr>
        ))}
      </DataTable>
      <div className="flex justify-center gap-2">
        <PrimaryButton outline onClick={() => report(true)}>
          Cash Paid Report
        </PrimaryButton>
        <PrimaryButton outline onClick={() => report(false)}>
          Cash Unpaid Report
        </PrimaryButton>
        <PrimaryButton outline onClick={() => report(true)}>
          Cash Paid Voucher
        </PrimaryButton>
        <PrimaryButton onClick={save} disabled={saving || changed.length === 0}>
          Save
        </PrimaryButton>
      </div>
    </PayrollScreen>
  );
}
