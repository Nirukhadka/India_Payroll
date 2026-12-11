"use client";

import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useMemo, useState } from "react";
import {
  DataTable,
  EmptyState,
  FilterSelect,
  InlineForm,
  PrimaryButton,
  useParityRecords,
} from "../../_components/payroll-parity-ui";
import {
  HelpLinks,
  PayrollScreen,
  currentPeriod,
  empCode,
  empName,
  inr,
  useEmployees,
  useWs,
} from "../../_shared/payroll-screen";

type SalaryHold = {
  period: string;
  amount: number;
  reason: string;
  remarks: string;
  releasedPeriod?: string;
  releasedReason?: string;
};

// Holds are stored as parityRecords (kind "payroll.hold-salary"); Release Salary releases them.
export default function HoldSalaryPage() {
  const [adding, setAdding] = useState(false);
  const { rows, save, remove } = useParityRecords<SalaryHold>("payroll.hold-salary");
  const ws = useWs();
  const employees = useEmployees(ws);
  const [employee, setEmployee] = useState("");
  const runs = useQuery(
    api.payroll.listRuns,
    ws ? { workspaceId: ws } : "skip",
  );
  const run = useMemo(
    () =>
      runs?.find(
        (r) =>
          r.periodMonth === currentPeriod() &&
          (r.runType ?? "regular") === "regular",
      ),
    [runs],
  );
  const details = useQuery(
    api.payroll.getRunDetails,
    ws && run ? { workspaceId: ws, payrollRunId: run._id } : "skip",
  );
  const held = (details?.items ?? []).filter((i) => i.isHold);
  const holds = (rows ?? []).filter(
    (r) => !r.data.releasedPeriod && (!employee || r.employeeId === employee),
  );
  const code = (id: string) => {
    const e = employees?.find((x) => x._id === id);
    return e ? empCode(e) : "";
  };
  const active = (employees ?? []).filter((e) => e.status === "active");
  const selectedEmp = employee || active[0]?._id || "";

  return (
    <PayrollScreen
      tab="payout"
      title="Hold Salary Payout"
      help={
        <>
          <p>
            The <strong>Hold Salary Payout</strong> page enables you to hold the
            salary for an employee whose details are yet to be verified or are
            incomplete in IndiaPay. It has no impact on the salary processing of
            the concerned employee. Click <strong>Hold Salary Payout</strong> to
            enter the details. Once updated, the employee and other details of
            the held salary are displayed in the below table.
          </p>
          <HelpLinks page="Hold Salary Payout" />
        </>
      }
    >
      <div className="flex items-center justify-between">
        <FilterSelect
          label="Employee"
          value={selectedEmp}
          onChange={setEmployee}
          options={active.map((e) => ({
            value: e._id,
            label: `${empName(e)} [${empCode(e)}]`,
          }))}
        />
        <PrimaryButton onClick={() => setAdding(true)}>Hold Salary Payout</PrimaryButton>
      </div>
      {adding && (
        <InlineForm
          employees={active}
          initial={{ employeeId: selectedEmp }}
          fields={[
            { key: "employeeId", label: "Employee", type: "employee", required: true },
            { key: "amount", label: "Hold Salary Payout", type: "number", required: true },
            { key: "reason", label: "Hold Reason", required: true },
            { key: "remarks", label: "Remarks" },
          ]}
          onSubmit={async (v) => {
            const amount = Number(v.amount);
            const ok = await save(
              {
                period: currentPeriod(),
                amount,
                reason: v.reason ?? "",
                remarks: v.remarks ?? "",
              },
              { employeeId: v.employeeId },
            );
            if (ok) setAdding(false);
          }}
          onCancel={() => setAdding(false)}
        />
      )}
      <DataTable
        columns={[
          "#",
          "Employee No",
          "Name",
          "Hold Salary Payout",
          "Hold Reason",
          "Remarks",
          "",
        ]}
        total={held.length + holds.length}
        empty={<EmptyState title="No records to view" />}
      >
        {held.map((i, n) => (
          <tr key={i._id}>
            <td className="px-3 py-2">{n + 1}</td>
            <td className="px-3 py-2">{code(i.employeeId)}</td>
            <td className="px-3 py-2">{i.employeeName}</td>
            <td className="px-3 py-2">{inr(i.netSalary, true)}</td>
            <td className="px-3 py-2" />
            <td className="px-3 py-2" />
            <td className="px-3 py-2" />
          </tr>
        ))}
        {holds.map((r, n) => (
          <tr key={r._id}>
            <td className="px-3 py-2">{held.length + n + 1}</td>
            <td className="px-3 py-2">{code(r.employeeId ?? "")}</td>
            <td className="px-3 py-2">
              {(() => {
                const e = employees?.find((x) => x._id === r.employeeId);
                return e ? empName(e) : "";
              })()}
            </td>
            <td className="px-3 py-2">{inr(r.data.amount, true)}</td>
            <td className="px-3 py-2">{r.data.reason}</td>
            <td className="px-3 py-2">{r.data.remarks}</td>
            <td className="px-3 py-2">
              <button
                type="button"
                className="text-[#3B5BDB] hover:underline"
                onClick={() => confirm("Delete this hold?") && remove(r._id)}
              >
                Delete
              </button>
            </td>
          </tr>
        ))}
      </DataTable>
    </PayrollScreen>
  );
}
