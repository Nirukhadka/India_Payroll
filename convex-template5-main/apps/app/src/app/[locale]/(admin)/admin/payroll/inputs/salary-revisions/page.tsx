"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import {
  DataTable,
  FilterSelect,
  HelpStrip,
  PayrollPage,
  PrimaryButton,
  employeeOptions,
  empName,
  empNo,
  fmtDate,
  money,
} from "../../_components/payroll-parity-ui";

const STATUS: Record<string, string> = {
  pending_approval: "PENDING",
  approved: "APPROVED",
  rejected: "REJECTED",
};

export default function SalaryRevisionsPage() {
  const { current, workspaces } = useWorkspace();
  const ws = current ?? workspaces[0]?._id;
  const [status, setStatus] = useState("pending_approval");
  const [employee, setEmployee] = useState("all");
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const employees = useQuery(api.employees.list, ws ? { workspaceId: ws } : "skip");
  const revisions = useQuery(
    api.payrollRevisionsHelper.listSalaryRevisions,
    ws ? { workspaceId: ws } : "skip",
  );
  const approve = useMutation(api.payrollRevisionsHelper.approveSalaryRevision);
  const reject = useMutation(api.parityPayroll.rejectSalaryRevision);

  const empById = new Map((employees ?? []).map((e) => [e._id as string, e]));
  const rows = (revisions ?? []).filter(
    (r) =>
      (status === "all" || r.status === status) &&
      (employee === "all" || r.employeeId === employee),
  );

  const toggle = (id: string) =>
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const review = async (fn: typeof approve | typeof reject) => {
    if (!ws) return;
    setBusy(true);
    setError(null);
    try {
      for (const id of checked) {
        await fn({ workspaceId: ws, revisionId: id as Id<"salaryRevisions"> });
      }
      setChecked(new Set());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Review failed");
    } finally {
      setBusy(false);
    }
  };

  const actions = (
    <div className="flex gap-2">
      <PrimaryButton outline disabled={checked.size === 0 || busy} onClick={() => review(approve)}>
        Approve
      </PrimaryButton>
      <PrimaryButton
        outline
        disabled={checked.size === 0 || busy}
        onClick={() => confirm(`Reject ${checked.size} revision(s)?`) && review(reject)}
      >
        Reject
      </PrimaryButton>
    </div>
  );

  return (
    <PayrollPage tab="inputs" subTitle="Salary Revisions">
      <HelpStrip explore="Salary Revisions">
        The <b>Salary Revisions</b> page lists all the employees whose salary
        has been revised or updated. You can approve or reject the{" "}
        <b>Salary Revisions</b> for employees. In case you have enabled the{" "}
        <b>Salary Revision Approval</b> option, and the user doing the entry is
        different from the user who approves the revision. The updated salary
        needs to be approved. This page enables you to view a list of all
        salary revisions/updates, and you can review them (Approve/Reject).
      </HelpStrip>

      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <FilterSelect
            label="Status"
            value={status}
            onChange={(v) => {
              setStatus(v);
              setChecked(new Set());
            }}
            options={[
              { value: "pending_approval", label: "PENDING" },
              { value: "approved", label: "APPROVED" },
              { value: "rejected", label: "REJECTED" },
              { value: "all", label: "ALL" },
            ]}
          />
          <FilterSelect
            label="Employee"
            value={employee}
            onChange={setEmployee}
            options={employeeOptions(employees)}
          />
        </div>
        {actions}
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}

      <DataTable
        columns={["", "#", "Employee Number", "Employee Name", "Revised Date", "Effective Date", "Arrear Effective date", "Payout Date", "Revised Salary", "%", "Status"]}
        total={rows.length}
        selected={checked.size}
      >
        {rows.map((r, i) => {
          const pct = r.previousGrossSalary
            ? ((r.revisedGrossSalary - r.previousGrossSalary) / r.previousGrossSalary) * 100
            : 0;
          return (
            <tr key={r._id}>
              <td className="px-3 py-2">
                <input
                  type="checkbox"
                  disabled={r.status !== "pending_approval"}
                  checked={checked.has(r._id)}
                  onChange={() => toggle(r._id)}
                  aria-label="Select revision"
                />
              </td>
              <td className="px-3 py-2">{i + 1}</td>
              <td className="px-3 py-2">{empNo(empById.get(r.employeeId))}</td>
              <td className="px-3 py-2">{empName(empById.get(r.employeeId))}</td>
              <td className="px-3 py-2">{fmtDate(r.createdAt)}</td>
              <td className="px-3 py-2">{fmtDate(r.effectiveDate)}</td>
              <td className="px-3 py-2">{fmtDate(r.effectiveDate)}</td>
              <td className="px-3 py-2" />
              <td className="px-3 py-2">{money(r.revisedGrossSalary)}</td>
              <td className="px-3 py-2">{pct.toFixed(2)}</td>
              <td className="px-3 py-2">{STATUS[r.status]}</td>
            </tr>
          );
        })}
      </DataTable>
      <div className="flex justify-end">{actions}</div>
    </PayrollPage>
  );
}
