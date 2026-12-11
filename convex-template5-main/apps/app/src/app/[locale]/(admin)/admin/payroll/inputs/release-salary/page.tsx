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
  currentPeriod,
  empName,
  empNo,
  employeeOptions,
  money,
  periodLabel,
  useParityRecords,
} from "../../_components/payroll-parity-ui";

type SalaryHold = {
  period: string;
  amount: number;
  reason: string;
  remarks: string;
  releasedPeriod?: string;
  releasedReason?: string;
};

// Lists holds saved on Payout > Hold Salary Payout (parityRecords "payroll.hold-salary").
export default function ReleaseSalaryPage() {
  const { current, workspaces } = useWorkspace();
  const ws = current ?? workspaces[0]?._id;
  const [holdMonth, setHoldMonth] = useState("all");
  const [released, setReleased] = useState("all");
  const [employee, setEmployee] = useState("all");

  const employees = useQuery(api.employees.list, ws ? { workspaceId: ws } : "skip");
  const { rows, save } = useParityRecords<SalaryHold>("payroll.hold-salary");
  const empById = new Map((employees ?? []).map((e) => [e._id as string, e]));
  const months = [...new Set((rows ?? []).map((r) => r.data.period))].sort().reverse();
  const visible = (rows ?? []).filter(
    (r) =>
      (holdMonth === "all" || r.data.period === holdMonth) &&
      (released === "all" || (released === "yes") === !!r.data.releasedPeriod) &&
      (employee === "all" || r.employeeId === employee),
  );

  return (
    <PayrollPage tab="inputs" subTitle="Release Salary">
      <HelpStrip explore="Release Salary">
        The <b>Release Salary</b> page enables you to view the employees&apos;
        salary that has been released after being on hold. You can also view
        the reasons for being on hold and other details.
      </HelpStrip>

      <div className="flex gap-2">
        <FilterSelect
          label="Hold Month"
          value={holdMonth}
          onChange={setHoldMonth}
          options={[
            { value: "all", label: "All" },
            ...months.map((m) => ({ value: m, label: periodLabel(m) })),
          ]}
        />
        <FilterSelect
          label="Released"
          value={released}
          onChange={setReleased}
          options={[
            { value: "all", label: "All" },
            { value: "yes", label: "Yes" },
            { value: "no", label: "No" },
          ]}
        />
        <FilterSelect
          label="Employee"
          value={employee}
          onChange={setEmployee}
          options={employeeOptions(employees)}
        />
      </div>

      <DataTable
        columns={["#", "Employee No", "Name", "Hold Payroll", "Hold Salary Payout", "Hold Reason", "Released Month", "Released Reason", "Status"]}
        total={visible.length}
        minHeight={480}
      >
        {visible.map((r, i) => {
          const e = empById.get(r.employeeId ?? "");
          const d = r.data;
          return (
            <tr key={r._id}>
              <td className="px-3 py-2">{i + 1}</td>
              <td className="px-3 py-2">{empNo(e)}</td>
              <td className="px-3 py-2">{empName(e)}</td>
              <td className="px-3 py-2">{periodLabel(d.period)}</td>
              <td className="px-3 py-2">{money(d.amount)}</td>
              <td className="px-3 py-2">{d.reason}</td>
              <td className="px-3 py-2">{d.releasedPeriod ? periodLabel(d.releasedPeriod) : ""}</td>
              <td className="px-3 py-2">{d.releasedReason ?? ""}</td>
              <td className="px-3 py-2">
                {d.releasedPeriod ? (
                  "Released"
                ) : (
                  <button
                    type="button"
                    className="text-[#3B5BDB] hover:underline"
                    onClick={() => {
                      const reason = prompt("Release reason");
                      if (reason !== null)
                        save(
                          { ...d, releasedPeriod: currentPeriod(), releasedReason: reason },
                          { id: r._id, employeeId: r.employeeId },
                        );
                    }}
                  >
                    Release
                  </button>
                )}
              </td>
            </tr>
          );
        })}
      </DataTable>
    </PayrollPage>
  );
}
