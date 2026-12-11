"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog, EmptyRows, HelpStrip, btnOutline, card, thRow } from "../../_hr-kit/hr-kit";
import { currentPeriod, fmtDate, money } from "../../payroll/_components/payroll-parity-ui";

const TABS = {
  override: ["#", "Employee No", "Employee Name", "Pay Items", "From Date", "To Date", "Value", "Reason", "Modified On"],
  "it-override": ["#", "Employee No", "Employee Name", "Income Tax", "Cess", "Surcharge", "Tax Amount", "Remarks"],
  "salary-inputs": ["#", "Employee No", "Employee Name", "Pay Items", "Effective Date", "Value", "Reason", "Modified On"],
} as const;
type Tab = keyof typeof TABS;
const LABEL: Record<Tab, string> = {
  override: "Override",
  "it-override": "Income Tax Override",
  "salary-inputs": "Salary Inputs",
};

export default function PayrollInputsCleanupPage() {
  const { current, workspaces } = useWorkspace();
  const ws = current ?? workspaces[0]?._id;
  const [tab, setTab] = useState<Tab>("override");
  const inputs = useQuery(
    api.payrollGovernance.listPayrollInputs,
    ws && tab === "salary-inputs" ? { workspaceId: ws, periodMonth: currentPeriod() } : "skip",
  );
  const rows = tab === "salary-inputs" ? (inputs ?? []) : [];
  const del = useMutation(api.payrollGovernance.deletePayrollInput);
  const [sel, setSel] = useState<Set<Id<"payrollInputs">>>(new Set());
  const [confirm, setConfirm] = useState(false);
  const toggle = (id: Id<"payrollInputs">) =>
    setSel((s) => {
      const n = new Set(s);
      if (!n.delete(id)) n.add(id);
      return n;
    });
  const deleteSelected = async () => {
    setConfirm(false);
    if (!ws) return;
    try {
      for (const inputId of sel) await del({ workspaceId: ws, inputId, reason: "Backroom payroll inputs cleanup" });
      toast.success("Deleted");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
    setSel(new Set());
  };

  return (
    <>
      <HelpStrip>{null}</HelpStrip>
      <div className="flex gap-1 border-b border-[#E4E7EC]">
        {(Object.keys(TABS) as Tab[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => {
              setTab(t);
              setSel(new Set());
            }}
            className={`px-3 py-2 text-xs ${tab === t ? "border-b-2 border-[#3B5BDB] text-slate-900" : "text-[#3B5BDB]"}`}
          >
            {LABEL[t]}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-3 text-xs">
        <label className="flex items-center gap-1">
          Pay Items
          <select className="rounded border border-[#CBD5E0] bg-white px-2 py-1">
            <option>All</option>
          </select>
        </label>
        {tab === "override" && (
          <label className="flex items-center gap-1">
            Override Status
            <select className="rounded border border-[#CBD5E0] bg-white px-2 py-1">
              <option>All</option>
              <option>Open</option>
              <option>Closed</option>
            </select>
          </label>
        )}
      </div>

      <div className={`${card} overflow-x-auto`}>
        <table className="w-full text-xs">
          <thead>
            <tr className={thRow}>
              {tab === "salary-inputs" && <th className="w-8 px-3 py-2.5" />}
              {TABS[tab].map((c) => (
                <th key={c} className="whitespace-nowrap px-3 py-2.5 text-left font-medium">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r._id} className="border-t border-[#E4E7EC]">
                <td className="px-3 py-2">
                  <input type="checkbox" aria-label="Select row" checked={sel.has(r._id)} onChange={() => toggle(r._id)} />
                </td>
                <td className="px-3 py-2">{i + 1}</td>
                <td className="px-3 py-2">{r.employeeCode}</td>
                <td className="px-3 py-2">{r.employeeName}</td>
                <td className="px-3 py-2 uppercase">{r.inputType.replace(/_/g, " ")}</td>
                <td className="px-3 py-2">{fmtDate(r.effectiveDate)}</td>
                <td className="px-3 py-2">{money(r.amount)}</td>
                <td className="px-3 py-2">{r.description}</td>
                <td className="px-3 py-2">{fmtDate(r.updatedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <EmptyRows />}
        <div className="border-t border-[#E4E7EC] px-3 py-2 text-[11px] text-slate-500">Total Items: {rows.length}</div>
      </div>

      {tab === "override" && (
        <label className="flex items-center gap-1 text-xs text-slate-600">
          <input type="checkbox" /> Override data might be considered in locked payroll months
        </label>
      )}
      <div className="flex justify-center gap-2">
        {tab === "override" && (
          <button type="button" disabled className={btnOutline}>
            Add To Date
          </button>
        )}
        <button
          type="button"
          disabled={sel.size === 0}
          title={tab === "salary-inputs" ? undefined : "Cleanup is not available in IndiaPay"}
          onClick={() => setConfirm(true)}
          className={btnOutline}
        >
          Delete Selected
        </button>
        <button type="button" disabled title="Cleanup is not available in IndiaPay" className={btnOutline}>
          Delete All
        </button>
      </div>
      {confirm && (
        <ConfirmDialog
          title="Delete Selected"
          message={`Delete ${sel.size} selected payroll input(s)? Inputs in locked payroll periods can't be deleted.`}
          confirmLabel="Delete"
          onConfirm={deleteSelected}
          onCancel={() => setConfirm(false)}
        />
      )}
    </>
  );
}
