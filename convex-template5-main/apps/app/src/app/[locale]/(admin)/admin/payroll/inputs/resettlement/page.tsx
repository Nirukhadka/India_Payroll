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
  InlineForm,
  currentPeriod,
  empName,
  empNo,
  employeeOptions,
  fmtDate,
  periodLabel,
  useParityRecords,
} from "../../_components/payroll-parity-ui";

type Resettlement = {
  period: string;
  leavingDate: string;
  settlementDate: string;
  resettlementDate: string;
  remarks: string;
};

// Resettlement entries are stored as parityRecords (kind "payroll.resettlement"); no recalculation runs here.
export default function ResettlementPage() {
  const { current, workspaces } = useWorkspace();
  const ws = current ?? workspaces[0]?._id;
  const period = currentPeriod();
  const [filter, setFilter] = useState(period);
  const [employee, setEmployee] = useState("all");

  const employees = useQuery(api.employees.list, ws ? { workspaceId: ws } : "skip");
  const [adding, setAdding] = useState(false);
  const { rows, save } = useParityRecords<Resettlement>("payroll.resettlement");
  const empById = new Map((employees ?? []).map((e) => [e._id as string, e]));
  const periods = [...new Set([period, ...(rows ?? []).map((r) => r.data.period)])].sort().reverse();
  const visible = (rows ?? []).filter(
    (r) => r.data.period === filter && (employee === "all" || r.employeeId === employee),
  );

  return (
    <PayrollPage tab="inputs" subTitle="Resettlement">
      <HelpStrip explore="Resettlement">
        The <b>Resettlement</b> page displays the list of employees for whom
        Full &amp; Final Settlement is done, and you can select those who need
        resettlement. During Full &amp; Final Settlement, there are chances of
        errors being committed. These errors may be brought to your notice by
        the concerned ex-employee, or you may discover them yourself. In such
        cases, the Full &amp; Final Settlement amount has to be recalculated.
      </HelpStrip>

      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <FilterSelect
            label="Filter"
            value={filter}
            onChange={setFilter}
            options={periods.map((p) => ({ value: p, label: periodLabel(p) }))}
          />
          <FilterSelect
            label="Employee"
            value={employee}
            onChange={setEmployee}
            options={employeeOptions(employees)}
          />
        </div>
        <PrimaryButton onClick={() => setAdding(true)}>Resettle Employee</PrimaryButton>
      </div>
      {adding && (
        <InlineForm
          employees={(employees ?? []).filter((e) => e.status !== "active")}
          initial={{ period: filter }}
          fields={[
            { key: "employeeId", label: "Employee", type: "employee", required: true },
            { key: "period", label: "Payout Month", type: "month", required: true },
            { key: "leavingDate", label: "Leaving Date", type: "date" },
            { key: "settlementDate", label: "Settlement Date", type: "date" },
            { key: "remarks", label: "Remarks" },
          ]}
          onSubmit={async (v) => {
            const ok = await save(
              {
                period: v.period ?? period,
                leavingDate: v.leavingDate ?? "",
                settlementDate: v.settlementDate ?? "",
                resettlementDate: new Date().toISOString().slice(0, 10),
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
        columns={["#", "Employee No", "Employee Name", "Payout Month", "Leaving Date", "Settlement Date", "Resettlement Date", "Remarks"]}
        total={visible.length}
        minHeight={480}
      >
        {visible.map((r, i) => {
          const e = empById.get(r.employeeId ?? "");
          return (
            <tr key={r._id}>
              <td className="px-3 py-2">{i + 1}</td>
              <td className="px-3 py-2">{empNo(e)}</td>
              <td className="px-3 py-2">{empName(e)}</td>
              <td className="px-3 py-2">{periodLabel(r.data.period)}</td>
              <td className="px-3 py-2">{fmtDate(r.data.leavingDate)}</td>
              <td className="px-3 py-2">{fmtDate(r.data.settlementDate)}</td>
              <td className="px-3 py-2">{fmtDate(r.data.resettlementDate)}</td>
              <td className="px-3 py-2">{r.data.remarks}</td>
            </tr>
          );
        })}
      </DataTable>
    </PayrollPage>
  );
}
