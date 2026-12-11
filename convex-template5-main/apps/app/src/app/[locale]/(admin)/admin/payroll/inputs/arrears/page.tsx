"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { Search } from "lucide-react";
import { useState } from "react";
import {
  DataTable,
  EmptyState,
  FilterSelect,
  HelpStrip,
  PayrollPage,
  PrimaryButton,
  InlineForm,
  currentPeriod,
  empName,
  empNo,
  employeeOptions,
  money,
  periodLabel,
  useParityRecords,
} from "../../_components/payroll-parity-ui";

type Arrear = { period: string; amount: number; remarks: string };

// Arrears entries are stored as parityRecords (kind "payroll.arrears"); processing stays disabled.
export default function ArrearsPage() {
  const { current, workspaces } = useWorkspace();
  const ws = current ?? workspaces[0]?._id;
  const period = currentPeriod();
  const [filter, setFilter] = useState(period);
  const [employee, setEmployee] = useState("all");
  const [search, setSearch] = useState("");
  const [adding, setAdding] = useState(false);
  const { rows, save, remove } = useParityRecords<Arrear>("payroll.arrears");

  const employees = useQuery(api.employees.list, ws ? { workspaceId: ws } : "skip");
  const unavailable = "Arrears processing runs with payroll and is not available here";
  const empById = new Map((employees ?? []).map((e) => [e._id as string, e]));
  const periods = [...new Set([period, ...(rows ?? []).map((r) => r.data.period)])].sort().reverse();
  const visible = (rows ?? []).filter((r) => {
    const e = empById.get(r.employeeId ?? "");
    const t = search.trim().toLowerCase();
    return (
      r.data.period === filter &&
      (employee === "all" || r.employeeId === employee) &&
      (!t || `${empName(e)} ${empNo(e)}`.toLowerCase().includes(t))
    );
  });

  return (
    <PayrollPage tab="inputs" subTitle="Arrears">
      <HelpStrip explore="Arrears">
        The <b>Arrears</b> calculator determines the difference between the
        revised pay and actual pay for the arrears period and then updates the
        arrears components. Various concerns, such as <b>taxation</b> and{" "}
        <b>statutory deductions</b>, are automatically handled. Click{" "}
        <b>+Pay Arrears</b> to calculate arrears for a set of employees.
      </HelpStrip>

      <div className="flex flex-wrap items-center justify-between gap-2">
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
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 rounded border border-[#CFD7E3] bg-white px-2 py-1">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search"
              className="w-40 bg-transparent text-xs outline-none"
            />
            <Search className="h-3.5 w-3.5 text-[#6B7A90]" />
          </div>
          <PrimaryButton outline disabled title={unavailable}>
            Process New Joinee Arrears
          </PrimaryButton>
          <PrimaryButton outline onClick={() => setAdding(true)}>
            + Pay Arrears
          </PrimaryButton>
        </div>
      </div>

      {adding && (
        <InlineForm
          employees={employees}
          initial={{ period: filter }}
          fields={[
            { key: "employeeId", label: "Employee", type: "employee", required: true },
            { key: "period", label: "Payroll", type: "month", required: true },
            { key: "amount", label: "Amount", type: "number", required: true },
            { key: "remarks", label: "Remarks" },
          ]}
          onSubmit={async (v) => {
            const ok = await save(
              { period: v.period ?? period, amount: Number(v.amount), remarks: v.remarks ?? "" },
              { employeeId: v.employeeId },
            );
            if (ok) setAdding(false);
          }}
          onCancel={() => setAdding(false)}
        />
      )}

      <DataTable
        columns={["#", "Employee No", "Employee Name", "Payroll", "Amount", "Actions"]}
        total={visible.length}
        minHeight={0}
        empty={
          <EmptyState
            title="Nothing to show!"
            subtitle="Employee arrears will appear here."
          />
        }
      >
        {visible.map((r, i) => {
          const e = empById.get(r.employeeId ?? "");
          return (
            <tr key={r._id}>
              <td className="px-3 py-2">{i + 1}</td>
              <td className="px-3 py-2">{empNo(e)}</td>
              <td className="px-3 py-2">{empName(e)}</td>
              <td className="px-3 py-2">{periodLabel(r.data.period)}</td>
              <td className="px-3 py-2">{money(r.data.amount)}</td>
              <td className="px-3 py-2">
                <button
                  type="button"
                  className="text-[#3B5BDB] hover:underline"
                  onClick={() => confirm("Delete this arrear entry?") && remove(r._id)}
                >
                  Delete
                </button>
              </td>
            </tr>
          );
        })}
      </DataTable>
      <div className="flex justify-center gap-2">
        <PrimaryButton disabled title={unavailable}>
          Process
        </PrimaryButton>
        <PrimaryButton disabled title={unavailable}>
          Process All
        </PrimaryButton>
      </div>
    </PayrollPage>
  );
}
