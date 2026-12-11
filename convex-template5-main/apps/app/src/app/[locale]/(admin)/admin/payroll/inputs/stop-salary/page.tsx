"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useState } from "react";
import {
  DataTable,
  FilterSelect,
  HelpStrip,
  PayrollPage,
  PrimaryButton,
  currentPeriod,
  employeeOptions,
  periodLabel,
  useParityRecords,
  empName,
  empNo,
} from "../../_components/payroll-parity-ui";

type Row = { employeeId: string; remarks: string };

// Stop-payment entries are stored as parityRecords (kind "payroll.stop-salary").
export default function StopSalaryProcessingPage() {
  const { current, workspaces } = useWorkspace();
  const ws = current ?? workspaces[0]?._id;
  const [employee, setEmployee] = useState("all");
  const { rows: saved, save, remove } = useParityRecords<{ remarks: string; period: string }>(
    "payroll.stop-salary",
  );
  const rows = (saved ?? []).map((r) => ({
    id: r._id,
    employeeId: r.employeeId as string,
    remarks: r.data.remarks,
    period: r.data.period,
  }));
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState<Row>({ employeeId: "", remarks: "" });

  const employees = useQuery(
    api.employees.list,
    ws ? { workspaceId: ws, status: "active" } : "skip",
  );
  const empById = new Map((employees ?? []).map((e) => [e._id as string, e]));
  const visible = rows.filter((r) => employee === "all" || r.employeeId === employee);

  return (
    <PayrollPage tab="inputs" subTitle="Stop Salary Processing">
      <HelpStrip explore="Stop Salary Processing">
        From the <b>Stop Salary Processing</b> page, you can stop processing the
        payroll for an employee. Click <b>Add Stop Salary Processing</b> to stop
        the payroll processing. This is usually done when an employee is on long
        leave without pay, absconding, on notice, or pending settlement. When
        you remove an employee from the list, the previous month&apos;s status
        is not affected and the employee continues to be on the stop-payment
        list for the previous months.
      </HelpStrip>

      <div className="max-w-[900px] space-y-3">
        <div className="flex items-center justify-between">
          <FilterSelect
            label="Employee"
            value={employee}
            onChange={setEmployee}
            options={employeeOptions(employees)}
          />
          <PrimaryButton outline onClick={() => setAdding(true)}>
            Add Stop Salary Processing
          </PrimaryButton>
        </div>

        {adding && (
          <div className="flex items-end gap-2 rounded border border-[#E4E7EC] bg-white p-3 text-xs">
            <label className="flex flex-col gap-1">
              Employee
              <select
                value={draft.employeeId}
                onChange={(e) => setDraft({ ...draft, employeeId: e.target.value })}
                className="rounded border border-[#CFD7E3] px-2 py-1"
              >
                <option value="">Select</option>
                {(employees ?? [])
                  .filter((e) => !rows.some((r) => r.employeeId === e._id))
                  .map((e) => (
                    <option key={e._id} value={e._id}>
                      {empName(e)}
                    </option>
                  ))}
              </select>
            </label>
            <label className="flex flex-1 flex-col gap-1">
              Remarks
              <input
                value={draft.remarks}
                onChange={(e) => setDraft({ ...draft, remarks: e.target.value })}
                className="rounded border border-[#CFD7E3] px-2 py-1"
              />
            </label>
            <PrimaryButton
              disabled={!draft.employeeId}
              onClick={async () => {
                if (
                  await save(
                    { remarks: draft.remarks, period: currentPeriod() },
                    { employeeId: draft.employeeId },
                  )
                ) {
                  setDraft({ employeeId: "", remarks: "" });
                  setAdding(false);
                }
              }}
            >
              Add
            </PrimaryButton>
            <PrimaryButton outline onClick={() => setAdding(false)}>
              Cancel
            </PrimaryButton>
          </div>
        )}

        <DataTable
          columns={["", "#", "Employee No", "Name", "From Payroll", "Remarks"]}
          total={visible.length}
          selected={checked.size}
        >
          {visible.map((r, i) => {
            const e = empById.get(r.employeeId);
            return (
              <tr key={r.employeeId}>
                <td className="px-3 py-2">
                  <input
                    type="checkbox"
                    checked={checked.has(r.employeeId)}
                    aria-label="Select row"
                    onChange={() => {
                      const next = new Set(checked);
                      if (next.has(r.employeeId)) next.delete(r.employeeId);
                      else next.add(r.employeeId);
                      setChecked(next);
                    }}
                  />
                </td>
                <td className="px-3 py-2">{i + 1}</td>
                <td className="px-3 py-2">{empNo(e)}</td>
                <td className="px-3 py-2">{empName(e)}</td>
                <td className="px-3 py-2">{periodLabel(r.period)}</td>
                <td className="px-3 py-2">{r.remarks}</td>
              </tr>
            );
          })}
        </DataTable>
        <div className="flex justify-end gap-2">
          <PrimaryButton
            outline
            disabled={checked.size === 0}
            onClick={async () => {
              if (!confirm(`Remove ${checked.size} employee(s) from stop salary processing?`)) return;
              for (const r of rows) if (checked.has(r.employeeId)) await remove(r.id);
              setChecked(new Set());
            }}
          >
            Delete
          </PrimaryButton>
        </div>
      </div>
    </PayrollPage>
  );
}
